chrome.runtime.onMessage.addListener((msg, _, sendResponse) => {
  if (msg.type === 'sseUsage') {
    if (msg.usage) {
      console.log('[Claude Usage] background received SSE usage', msg.usage);
      chrome.storage.local.set({ usage: msg.usage, lastFetch: Date.now() });
    }
    return false;
  }
});

chrome.tabs.onUpdated.addListener(async (tabId, changeInfo, tab) => {
  if (changeInfo.status !== 'complete' || !tab.url?.includes('claude.ai')) return;

  try {
    await chrome.scripting.executeScript({
      target: { tabId },
      world: 'MAIN',
      func: () => {
        if (window.__claudeUsageSseHookInstalled) return;
        window.__claudeUsageSseHookInstalled = true;
        console.log('[Claude Usage] SSE fetch hook installed');

        const isCompletionUrl = (url) => /^https?:\/\/claude\.ai\/api\/organizations\/[^/]+\/chat_conversations\/[^/]+\/(retry_)?completion$/.test(url.split(/[?#]/)[0]);
        const prevFetch = window.fetch.bind(window);

        const parseMessageLimit = (messageLimit) => {
          if (!messageLimit?.windows) return null;

          const normalizeWindow = (win) => {
            if (!win || typeof win.resets_at !== 'number') return null;
            const util = typeof win.utilization === 'number' ? win.utilization : 0;
            return {
              utilization: Math.min(100, Math.max(0, Math.round((util > 1 ? util / 100 : util) * 100))),
              resets_at: new Date(win.resets_at * 1000).toISOString(),
            };
          };

          const usage = {
            five_hour: normalizeWindow(messageLimit.windows['5h'] || messageLimit.windows['5H']),
            seven_day: normalizeWindow(messageLimit.windows['7d'] || messageLimit.windows['7D']),
          };

          return usage.five_hour || usage.seven_day ? usage : null;
        };

        window.fetch = async (...args) => {
          const response = await prevFetch(...args);
          let url;
          try {
            const input = args[0];
            url = typeof input === 'string' ? input : input?.url || '';
            if (url.startsWith('/')) url = 'https://claude.ai' + url;
          } catch (e) {
            return response;
          }

          if (!isCompletionUrl(url)) return response;
          console.log('[Claude Usage] completion response intercepted', response.status, response.headers.get('content-type'));

          // Never await the clone here. Awaiting clone.text() would hold up the original fetch
          // promise until the entire SSE response finished, disabling Claude's word-by-word UI.
          void (async () => {
            try {
              const reader = response.clone().body?.getReader();
              if (!reader) return;

              const decoder = new TextDecoder();
              let buffer = '';
              let capturedChars = 0;

              const inspectRecord = (record) => {
                for (const line of record.split(/\r?\n/)) {
                  if (!line.startsWith('data:')) continue;
                  try {
                    const payload = JSON.parse(line.slice(5).trim());
                    const messageLimit = payload?.message_limit || payload;
                    const usage = parseMessageLimit(messageLimit);
                    if (usage) {
                      console.log('[Claude Usage] usage found in SSE', usage);
                      window.postMessage({ type: 'claudeUsageTrackerStream', messageLimit, usage }, '*');
                    }
                  } catch (e) {
                    // ignore malformed SSE payloads
                  }
                }
              };

              for (;;) {
                const { done, value } = await reader.read();
                if (done) {
                  buffer += decoder.decode();
                  if (buffer.trim()) inspectRecord(buffer);
                  break;
                }

                buffer += decoder.decode(value, { stream: true });
                capturedChars += value.byteLength;
                let boundary;
                while ((boundary = buffer.indexOf('\n\n')) !== -1) {
                  inspectRecord(buffer.slice(0, boundary));
                  buffer = buffer.slice(boundary + 2);
                }
              }

              console.log('[Claude Usage] completion stream inspected', capturedChars, 'bytes');
            } catch (e) {
              console.warn('[Claude Usage] SSE inspection failed', e);
            }
          })();

          return response;
        };
      },
    });

    await chrome.scripting.executeScript({
      target: { tabId },
      files: ['content.js'],
    });
  } catch (e) {
    console.error('Failed to inject content script:', e);
  }
});