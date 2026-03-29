document.addEventListener('DOMContentLoaded', () => {
    // UI Elements
    const geminiKeyInput = document.getElementById('geminiApiKey');
    const elevenLabsKeyInput = document.getElementById('elevenLabsApiKey');
    const saveConfigBtn = document.getElementById('saveConfigBtn');
    const saveStatus = document.getElementById('saveStatus');
    const topicInput = document.getElementById('topicInput');
    const searchBtn = document.getElementById('searchBtn');
    
    const chatMessages = document.getElementById('chatMessages');
    const emptyState = document.getElementById('emptyState');
    const ttsIndicator = document.getElementById('ttsIndicator');
    const stopAudioBtn = document.getElementById('stopAudioBtn');
    const audioPlayer = document.getElementById('ttsAudioPlayer');
    const menuToggle = document.getElementById('menuToggle');
    const sidebar = document.getElementById('sidebar');
    const closeSidebar = document.getElementById('closeSidebar');
    const sidebarOverlay = document.getElementById('sidebarOverlay');
    
    // New Elements
    const themeSelect = document.getElementById('themeSelect');
    const viewBookmarksBtn = document.getElementById('viewBookmarksBtn');
    const bookmarksModal = document.getElementById('bookmarksModal');
    const closeBookmarksBtn = document.getElementById('closeBookmarksBtn');
    const bookmarksList = document.getElementById('bookmarksList');

    let isPlaying = false;
    let usingNativeTTS = false;
    
    // Chat Context
    let chatHistory = [];

    // Custom Toast UI
    function showToast(message, isError = false) {
        let toast = document.getElementById('toastNotification');
        if (!toast) {
            toast = document.createElement('div');
            toast.id = 'toastNotification';
            toast.className = 'toast-notification';
            document.body.appendChild(toast);
        }
        
        const icon = isError ? '<i class="fa-solid fa-circle-exclamation" style="color:var(--error)"></i>' : '<i class="fa-solid fa-circle-info" style="color:var(--accent)"></i>';
        toast.innerHTML = `${icon} <span>${message}</span>`;
        
        // Trigger reflow
        void toast.offsetWidth;
        toast.classList.add('show');
        
        setTimeout(() => {
            toast.classList.remove('show');
        }, 4000);
    }

    // Load saved keys and theme
    const savedGeminiKey = localStorage.getItem('geminiKey');
    const savedElevenLabsKey = localStorage.getItem('elevenLabsKey');
    const savedTheme = localStorage.getItem('appTheme') || 'dark';

    if (savedGeminiKey) geminiKeyInput.value = savedGeminiKey;
    if (savedElevenLabsKey) elevenLabsKeyInput.value = savedElevenLabsKey;
    
    themeSelect.value = savedTheme;
    document.documentElement.setAttribute('data-theme', savedTheme);

    themeSelect.addEventListener('change', (e) => {
        const theme = e.target.value;
        document.documentElement.setAttribute('data-theme', theme);
        localStorage.setItem('appTheme', theme);
    });

    // Mobile Menu Toggle
    function openSidebar() {
        sidebar.classList.add('active');
        sidebarOverlay.classList.add('active');
    }

    function closeSidebarUi() {
        sidebar.classList.remove('active');
        sidebarOverlay.classList.remove('active');
    }

    menuToggle.addEventListener('click', openSidebar);
    closeSidebar.addEventListener('click', closeSidebarUi);
    sidebarOverlay.addEventListener('click', closeSidebarUi);

    // Save Keys
    saveConfigBtn.addEventListener('click', () => {
        const gKey = geminiKeyInput.value.trim();
        const eKey = elevenLabsKeyInput.value.trim();

        if (!gKey) {
            saveStatus.textContent = 'Gemini API Key is required.';
            saveStatus.style.color = 'var(--error)';
            return;
        }

        localStorage.setItem('geminiKey', gKey);
        if (eKey) {
            localStorage.setItem('elevenLabsKey', eKey);
        } else {
            localStorage.removeItem('elevenLabsKey');
        }

        saveStatus.textContent = 'Configuration saved securely!';
        saveStatus.style.color = 'var(--success)';
        
        setTimeout(() => {
            saveStatus.textContent = '';
        }, 3000);
    });

    // Auto resize textarea
    topicInput.addEventListener('input', function() {
        this.style.height = 'auto';
        this.style.height = (this.scrollHeight) + 'px';
    });

    // Perform Search Action
    searchBtn.addEventListener('click', handleChatSubmit);
    topicInput.addEventListener('keydown', (e) => {
        if (e.key === 'Enter' && !e.shiftKey) {
            e.preventDefault();
            handleChatSubmit();
        }
    });

    async function handleChatSubmit() {
        const topic = topicInput.value.trim();
        const gKey = geminiKeyInput.value.trim();

        if (!topic) return;

        if (!gKey) {
            showToast('Please configure your Gemini API Key in the sidebar first.', true);
            openSidebar();
            return;
        }

        // Hide empty state
        if (emptyState) emptyState.style.display = 'none';

        // Add User Message UI
        appendMessage('user', topic);
        
        // Push user message to history
        chatHistory.push({
            role: "user",
            parts: [{ text: topic }]
        });

        // Reset input
        topicInput.value = '';
        topicInput.style.height = 'auto';

        // Show Loading AI Message
        const loadingId = 'loading-' + Date.now();
        appendMessage('ai', '<div class="spinner" style="width: 24px; height: 24px;"></div>', loadingId);

        try {
            // Construct payload with conversation history
            // Standard system instruction for the bot
            const systemPrompt = "You are an advanced Research Analysis AI Assistant. Keep your answers informative, proper, direct, and simplified. Target audience: Researchers, Developers, Students, and Scientists. Use headings and bullet points for all structured lists. Provide error-free facts.";
            
            const url = `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent?key=${gKey}`;
            
            const response = await fetch(url, {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json'
                },
                body: JSON.stringify({
                    system_instruction: {
                        parts: { text: systemPrompt }
                    },
                    contents: chatHistory
                })
            });

            const data = await response.json();

            if (!response.ok) {
                let errMsg = 'Failed to generate content.';
                if (data.error && data.error.message) errMsg = data.error.message;
                throw new Error(errMsg);
            }

            const markdownText = data.candidates[0].content.parts[0].text;
            
            // Push AI response to history
            chatHistory.push({
                role: "model",
                parts: [{ text: markdownText }]
            });

            // Render HTML
            const htmlContent = marked.parse(markdownText);
            const plainText = extractPlainText(htmlContent);
            
            // Remove loading
            replaceMessage(loadingId, htmlContent, plainText, markdownText);

        } catch (error) {
            chatHistory.pop(); // Remove user message from API history since it failed
            replaceMessage(loadingId, `<div style="color: var(--error);"><i class="fa-solid fa-triangle-exclamation"></i> Error: ${error.message}</div>`);
        }
    }

    function appendMessage(role, contentHTML, id = null) {
        const msgDiv = document.createElement('div');
        msgDiv.className = `chat-message ${role}`;
        if (id) msgDiv.id = id;

        if (role === 'ai') {
            msgDiv.innerHTML = `
                <div class="report-content">${contentHTML}</div>
            `;
        } else {
            msgDiv.textContent = contentHTML; // raw string for user
        }

        chatMessages.appendChild(msgDiv);
        scrollToBottom();
    }

    function replaceMessage(id, contentHTML, rawTextForTts = null, markdownText = null) {
        const msgDiv = document.getElementById(id);
        if (!msgDiv) return;

        let additionalHtml = '';
        if (rawTextForTts) {
            // Safely embed text for TTS via data attribute (URI encoded to prevent quotes breaking HTML)
            const safeText = encodeURIComponent(rawTextForTts);
            const safeMarkdown = encodeURIComponent(markdownText || rawTextForTts);
            const safeHtml = encodeURIComponent(contentHTML);
            
            const eKey = elevenLabsKeyInput.value.trim();
            const btnLabel = eKey ? 'Listen (HD)' : 'Listen';

            additionalHtml = `
            <div class="chat-actions">
                <button class="btn-action tts-play-btn" data-text="${safeText}" title="Play audio for this message">
                    <i class="fa-solid fa-volume-high"></i> <span class="lbl">${btnLabel}</span>
                </button>
                <button class="btn-action bookmark-btn" data-html="${safeHtml}" data-markdown="${safeMarkdown}" title="Bookmark this response">
                    <i class="fa-regular fa-bookmark"></i> <span class="lbl">Save</span>
                </button>
                <button class="btn-action download-btn" data-markdown="${safeMarkdown}" title="Download as Report">
                    <i class="fa-solid fa-download"></i> <span class="lbl">Report</span>
                </button>
            </div>`;
        }

        msgDiv.innerHTML = `
            <div class="report-content">${contentHTML}</div>
            ${additionalHtml}
        `;
        
        // Attach event listeners
        if (rawTextForTts) {
            const btn = msgDiv.querySelector('.tts-play-btn');
            if (btn) {
                btn.addEventListener('click', () => {
                   const decoded = decodeURIComponent(btn.getAttribute('data-text'));
                   generateAndPlayAudio(decoded, btn);
                });
            }

            const bookmarkBtn = msgDiv.querySelector('.bookmark-btn');
            if (bookmarkBtn) {
                bookmarkBtn.addEventListener('click', () => {
                   const decodedHtml = decodeURIComponent(bookmarkBtn.getAttribute('data-html'));
                   const decodedMd = decodeURIComponent(bookmarkBtn.getAttribute('data-markdown'));
                   saveBookmark(decodedHtml, decodedMd);
                   
                   bookmarkBtn.innerHTML = '<i class="fa-solid fa-bookmark"></i> <span class="lbl">Saved</span>';
                   bookmarkBtn.style.color = 'var(--success)';
                });
            }

            const downloadBtn = msgDiv.querySelector('.download-btn');
            if (downloadBtn) {
                downloadBtn.addEventListener('click', () => {
                    const decodedMd = decodeURIComponent(downloadBtn.getAttribute('data-markdown'));
                    downloadReportFile(decodedMd);
                });
            }
        }
        
        scrollToBottom();
    }

    function scrollToBottom() {
        chatMessages.scrollTop = chatMessages.scrollHeight;
    }

    // --- Audio Logic ---
    let currentlySpeakingBtn = null;

    stopAudioBtn.addEventListener('click', stopAudioPlayback);

    async function generateAndPlayAudio(textToSpeak, btnElement) {
        if (!textToSpeak) return;

        // Stop any currently playing audio
        stopAudioPlayback();

        const eKey = elevenLabsKeyInput.value.trim();
        currentlySpeakingBtn = btnElement;
        
        if (btnElement) {
            btnElement.disabled = true;
        }

        if (!eKey) {
            // Native Browser Fallback
            usingNativeTTS = true;
            stopAudioBtn.style.display = 'inline-flex';
            
            const utterance = new SpeechSynthesisUtterance(textToSpeak);
            utterance.rate = 1.0;
            const voices = window.speechSynthesis.getVoices();
            if (voices.length > 0) {
                utterance.voice = voices.find(v => v.lang.includes('en-') && (v.name.includes('Google') || v.name.includes('Premium'))) || voices[0];
            }
            
            utterance.onend = () => cleanupAudioPlayback();
            utterance.onerror = () => cleanupAudioPlayback();
            
            window.speechSynthesis.speak(utterance);
            isPlaying = true;
            return;
        }

        // ElevenLabs Handling
        usingNativeTTS = false;
        ttsIndicator.style.display = 'block';
        
        try {
            const voiceId = '21m00Tcm4TlvDq8ikWAM'; 
            
            const response = await fetch(`https://api.elevenlabs.io/v1/text-to-speech/${voiceId}`, {
                method: 'POST',
                headers: {
                    'Accept': 'audio/mpeg',
                    'Content-Type': 'application/json',
                    'xi-api-key': eKey
                },
                body: JSON.stringify({
                    text: textToSpeak.substring(0, 4999), 
                    model_id: 'eleven_turbo_v2_5', 
                    voice_settings: {
                        stability: 0.5,
                        similarity_boost: 0.5
                    }
                })
            });

            if (!response.ok) {
                const errData = await response.json();
                throw new Error(errData.detail?.message || 'Failed to generate audio.');
            }

            const audioBlob = await response.blob();
            const audioUrl = URL.createObjectURL(audioBlob);

            audioPlayer.src = audioUrl;
            
            ttsIndicator.style.display = 'none';
            stopAudioBtn.style.display = 'inline-flex';
            
            await audioPlayer.play();
            isPlaying = true;

        } catch (error) {
            ttsIndicator.style.display = 'none';
            cleanupAudioPlayback();
            showToast(`Voice Error: ${error.message}`, true);
        }
    }

    function stopAudioPlayback() {
        if (usingNativeTTS) {
            window.speechSynthesis.cancel();
        } else {
            if (isPlaying || !audioPlayer.paused) {
                audioPlayer.pause();
                audioPlayer.currentTime = 0;
            }
        }
        cleanupAudioPlayback();
    }

    function cleanupAudioPlayback() {
        isPlaying = false;
        stopAudioBtn.style.display = 'none';
        
        if (currentlySpeakingBtn) {
            currentlySpeakingBtn.disabled = false;
            currentlySpeakingBtn = null;
        }
    }

    // Utility: Extract pure text from HTML to have clean TTS
    function extractPlainText(htmlString) {
        const tempDiv = document.createElement("div");
        tempDiv.innerHTML = htmlString;
        let text = tempDiv.innerText || tempDiv.textContent;
        text = text.replace(/[\*\#\_]/g, ''); 
        return text;
    }

    // Handle end of audio
    audioPlayer.addEventListener('ended', () => {
        cleanupAudioPlayback();
    });

    // --- Bookmarks Logic ---
    function saveBookmark(htmlContent, markdownText) {
        let bookmarks = JSON.parse(localStorage.getItem('savedBookmarks') || '[]');
        
        // Prevent exact duplicates
        const exists = bookmarks.some(bm => bm.markdown === markdownText);
        if (exists) {
            showToast('This report is already bookmarked!', true);
            return;
        }

        bookmarks.push({
            id: Date.now(),
            html: htmlContent,
            markdown: markdownText,
            timestamp: new Date().toLocaleString()
        });
        localStorage.setItem('savedBookmarks', JSON.stringify(bookmarks));
        showToast('Report bookmarked successfully!');
    }

    function renderBookmarks() {
        let bookmarks = JSON.parse(localStorage.getItem('savedBookmarks') || '[]');
        bookmarksList.innerHTML = '';

        if (bookmarks.length === 0) {
            bookmarksList.innerHTML = '<p class="empty-bookmarks">No bookmarks saved yet.</p>';
            return;
        }

        // Reverse to show newest first
        bookmarks.reverse().forEach(bm => {
            const item = document.createElement('div');
            item.className = 'bookmark-item';
            
            // Limit preview
            const previewHtml = bm.html;
            const safeMarkdown = encodeURIComponent(bm.markdown);

            item.innerHTML = `
                <div class="bookmark-item-content">
                    <div class="report-content">${previewHtml}</div>
                </div>
                <div class="bookmark-footer">
                    <div class="bookmark-date">
                        <i class="fa-regular fa-clock"></i> ${bm.timestamp}
                    </div>
                    <div class="bookmark-actions">
                        <button class="btn-action report-expand-btn" title="Toggle Expand">
                            <i class="fa-solid fa-chevron-down"></i> <span class="lbl-expand">Expand</span>
                        </button>
                        <button class="btn-action report-dl-btn" data-markdown="${safeMarkdown}" title="Download Report">
                            <i class="fa-solid fa-download"></i> Download
                        </button>
                        <button class="btn-action report-del-btn" data-id="${bm.id}" title="Delete Bookmark">
                            <i class="fa-solid fa-trash"></i> Delete
                        </button>
                    </div>
                </div>
            `;
            
            bookmarksList.appendChild(item);
        });

        // Attach events
        document.querySelectorAll('.report-expand-btn').forEach(btn => {
            btn.addEventListener('click', (e) => {
                const itemContent = e.target.closest('.bookmark-item').querySelector('.bookmark-item-content');
                const isExpanded = itemContent.classList.toggle('expanded');
                
                if (isExpanded) {
                    btn.innerHTML = '<i class="fa-solid fa-chevron-up"></i> <span class="lbl-expand">Collapse</span>';
                } else {
                    btn.innerHTML = '<i class="fa-solid fa-chevron-down"></i> <span class="lbl-expand">Expand</span>';
                }
            });
        });

        document.querySelectorAll('.report-dl-btn').forEach(btn => {
            btn.addEventListener('click', () => {
                const md = decodeURIComponent(btn.getAttribute('data-markdown'));
                downloadReportFile(md);
            });
        });

        document.querySelectorAll('.report-del-btn').forEach(btn => {
            btn.addEventListener('click', (e) => {
                const id = e.target.closest('button').getAttribute('data-id');
                deleteBookmark(id);
            });
        });
    }

    function deleteBookmark(id) {
        let bookmarks = JSON.parse(localStorage.getItem('savedBookmarks') || '[]');
        bookmarks = bookmarks.filter(bm => bm.id != id);
        localStorage.setItem('savedBookmarks', JSON.stringify(bookmarks));
        renderBookmarks();
        showToast('Bookmark removed');
    }

    const clearAllBookmarksBtn = document.getElementById('clearAllBookmarksBtn');
    if (clearAllBookmarksBtn) {
        clearAllBookmarksBtn.addEventListener('click', () => {
            if (confirm('Are you sure you want to delete all saved bookmarks?')) {
                localStorage.removeItem('savedBookmarks');
                renderBookmarks();
                showToast('All bookmarks cleared');
            }
        });
    }

    viewBookmarksBtn.addEventListener('click', () => {
        closeSidebarUi(); // Close mobile sidebar if open
        renderBookmarks();
        bookmarksModal.classList.add('active');
    });

    closeBookmarksBtn.addEventListener('click', () => {
        bookmarksModal.classList.remove('active');
    });

    bookmarksModal.addEventListener('click', (e) => {
        if (e.target === bookmarksModal) {
            bookmarksModal.classList.remove('active');
        }
    });

    // --- Download Logic ---
    function downloadReportFile(markdownText) {
        const blob = new Blob([markdownText], { type: 'text/markdown' });
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = `Research_Report_${new Date().toISOString().split('T')[0]}.md`;
        document.body.appendChild(a);
        a.click();
        document.body.removeChild(a);
        URL.revokeObjectURL(url);
        showToast('Report downloaded successfully!');
    }
});
