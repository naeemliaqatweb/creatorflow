/* ==========================================================================
   CreatorFlow - Application Logic & Optimized Iframe Builders
   ========================================================================== */

document.addEventListener('DOMContentLoaded', () => {

    // --- Defensive DOM Selector Wrappers ---
    function safeQuery(selector) {
        return document.querySelector(selector);
    }

    function safeQueryAll(selector) {
        return document.querySelectorAll(selector);
    }

    function addSafeListener(idOrSelector, event, callback) {
        const element = idOrSelector.startsWith('.') || idOrSelector.startsWith('#') || idOrSelector.includes(' ')
            ? safeQuery(idOrSelector)
            : document.getElementById(idOrSelector);
            
        if (element) {
            element.addEventListener(event, callback);
        }
    }

    // --- State Storage ---
    const state = {
        activeTool: 'dashboard',
        activeGridUrl: '',
        activeGridType: '',
        videoCount: 4,
        aspectRatio: '16/9',
        isMuted: 1, // Default: 1 (muted autoplay), 0 (unmuted manual click)
        launchMode: 'iframe', // Default: 'iframe' grid, 'popup' opens separate windows
        sineNodes: JSON.parse(localStorage.getItem('creatorflow_sine_nodes') || localStorage.getItem('omniview_sine_nodes') || '[]'),
        instaSineNodes: JSON.parse(localStorage.getItem('creatorflow_insta_sine_nodes') || localStorage.getItem('omniview_insta_sine_nodes') || '[]')
    };

    // --- Ad-Gate Selectors & Circular Config ---
    const adGateModal = document.getElementById('ad-gate-modal');
    const countdownNumber = document.getElementById('countdown-number');
    const btnUnlockClose = document.getElementById('btn-unlock-close');
    const progressIndicator = document.getElementById('progress-indicator');
    const circumference = 2 * Math.PI * 26; // radius is 26

    // --- file:// protocol warning banner injection ---
    if (window.location.protocol === 'file:') {
        const warningBanner = document.createElement('div');
        warningBanner.className = 'alert-info-mini border-glow';
        warningBanner.style.background = 'rgba(239, 68, 68, 0.15)';
        warningBanner.style.borderColor = 'var(--danger-color)';
        warningBanner.style.color = '#f87171';
        warningBanner.style.margin = '0 0 1.5rem 0';
        warningBanner.style.padding = '1rem 1.25rem';
        warningBanner.style.fontSize = '12.5px';
        warningBanner.style.borderRadius = 'var(--radius-md)';
        warningBanner.innerHTML = `
            <i class="fa-solid fa-triangle-exclamation" style="color: var(--danger-color); font-size: 18px; margin-right: 0.5rem; margin-top: 2px;"></i>
            <span><strong>Local File Mode Detected:</strong> You opened index.html directly from a file path. Facebook and YouTube players <strong>block</strong> embeds on <code>file://</code> URLs. Please serve this site from a local server (e.g. <code>localhost</code>) or host it on <strong>GitHub Pages</strong> to test viewports.</span>
        `;
        const mainWrapper = safeQuery('.main-wrapper');
        if (mainWrapper) {
            mainWrapper.insertBefore(warningBanner, mainWrapper.firstChild);
        }
    }

    // --- 1. Universal Configuration Panel Binding ---
    const universalConfigBoard = document.getElementById('universal-config-board');
    const presetBtns = safeQueryAll('.grid-presets .preset-btn');
    const customCountInput = document.getElementById('custom-count');
    const ratioBtns = safeQueryAll('.toggle-group .ratio-btn');
    const audioBtns = safeQueryAll('.audio-toggle .audio-btn');
    const launchBtns = safeQueryAll('.toggle-group .launch-btn');

    // Launch method toggle (Iframe Grid vs Popup window)
    launchBtns.forEach(btn => {
        btn.addEventListener('click', () => {
            launchBtns.forEach(b => b.classList.remove('active'));
            btn.classList.add('active');
            state.launchMode = btn.getAttribute('data-mode');
        });
    });

    // Preset counts
    presetBtns.forEach(btn => {
        btn.addEventListener('click', () => {
            presetBtns.forEach(b => b.classList.remove('active'));
            btn.classList.add('active');
            if (customCountInput) customCountInput.value = '';
            
            state.videoCount = parseInt(btn.getAttribute('data-count'), 10);
        });
    });

    // Custom counts
    if (customCountInput) {
        customCountInput.addEventListener('input', () => {
            presetBtns.forEach(b => b.classList.remove('active'));
            let val = parseInt(customCountInput.value, 10);
            if (isNaN(val) || val < 1) val = 1;
            if (val > 32) val = 32;
            state.videoCount = val;
        });
    }

    // Ratios (Landscape vs Portrait)
    ratioBtns.forEach(btn => {
        btn.addEventListener('click', () => {
            ratioBtns.forEach(b => b.classList.remove('active'));
            btn.classList.add('active');
            state.aspectRatio = btn.getAttribute('data-ratio');
        });
    });

    function setRatioUI(ratio) {
        ratioBtns.forEach(btn => {
            if (btn.getAttribute('data-ratio') === ratio) {
                btn.classList.add('active');
            } else {
                btn.classList.remove('active');
            }
        });
        state.aspectRatio = ratio;
    }

    // Audio Play Mode (Muted Autoplay vs Unmuted Real Views)
    audioBtns.forEach(btn => {
        btn.addEventListener('click', () => {
            audioBtns.forEach(b => b.classList.remove('active'));
            btn.classList.add('active');
            state.isMuted = parseInt(btn.getAttribute('data-mute'), 10);
        });
    });


    // --- 2. Dashboard Router Navigation Controller ---
    const headerTabs = safeQueryAll('.header-nav .header-tab');
    const toolSections = safeQueryAll('.tool-section');
    const dynamicResultsCard = document.getElementById('dynamic-results-card');
    const mainVideoGrid = document.getElementById('main-video-grid');
    const viewportStatusText = document.getElementById('viewport-status-text');

    function switchActiveTool(toolId) {
        state.activeTool = toolId;

        // Toggle visibility of tools
        toolSections.forEach(sec => sec.classList.remove('active'));
        const targetSection = document.getElementById(`tool-${toolId}`);
        if (targetSection) {
            targetSection.classList.add('active');
        }

        // Apply Platform Themes
        document.body.className = '';
        if (toolId.includes('yt') || toolId === 'multi-shorts') {
            document.body.classList.add('theme-youtube');
        } else if (toolId.includes('fb')) {
            document.body.classList.add('theme-facebook');
        } else if (toolId.includes('insta')) {
            document.body.classList.add('theme-instagram');
        } else if (toolId.includes('tiktok')) {
            document.body.classList.add('theme-tiktok');
        } else if (toolId.includes('twitch')) {
            document.body.classList.add('theme-twitch');
        } else {
            document.body.classList.add('theme-default');
        }

        // Toggles Universal Config Card visibility
        const isViewportTool = ['multi-live', 'multi-shorts', 'multi-browser', 'multi-browser-2', 'yt-views', 'insta-browser', 'insta-live', 'tiktok-browser', 'bilibili-browser', 'twitch-browser', 'kick-browser', 'fb-browser'].includes(toolId);
        
        if (universalConfigBoard) {
            if (isViewportTool) {
                universalConfigBoard.classList.remove('hidden');
                
                // Smart auto-preset aspect ratio defaults
                if (['multi-shorts', 'insta-browser', 'insta-live', 'tiktok-browser'].includes(toolId)) {
                    setRatioUI('9/16');
                } else {
                    setRatioUI('16/9');
                }
            } else {
                universalConfigBoard.classList.add('hidden');
            }
        }

        // Toggle Grid results card
        if (dynamicResultsCard) {
            if (isViewportTool && state.activeGridUrl && state.activeGridType === toolId) {
                dynamicResultsCard.classList.remove('hidden');
            } else {
                dynamicResultsCard.classList.add('hidden');
            }
        }
    }

    // Header navigation click binds
    headerTabs.forEach(tab => {
        tab.addEventListener('click', () => {
            headerTabs.forEach(t => t.classList.remove('active'));
            tab.classList.add('active');

            const tabTarget = tab.getAttribute('data-tab');
            switchActiveTool(tabTarget);
        });
    });

    // Landing grid cards click binds
    const toolCards = safeQueryAll('.tools-grid .tool-card');
    toolCards.forEach(card => {
        card.addEventListener('click', () => {
            const targetTool = card.getAttribute('data-target');
            
            headerTabs.forEach(t => {
                if (t.getAttribute('data-tab') === 'dashboard') {
                    t.classList.add('active');
                } else {
                    t.classList.remove('active');
                }
            });

            switchActiveTool(targetTool);
        });
    });

    // "Back to Dashboard" click binds
    const backBtns = safeQueryAll('.btn-back-dashboard');
    backBtns.forEach(btn => {
        btn.addEventListener('click', () => {
            headerTabs.forEach(t => {
                if (t.getAttribute('data-tab') === 'dashboard') {
                    t.classList.add('active');
                } else {
                    t.classList.remove('active');
                }
            });
            switchActiveTool('dashboard');
        });
    });


    // --- 3. Platform Regex Parsers ---
    const regexRules = {
        youtube: /(?:youtube\.com\/(?:[^\/]+\/.+\/|(?:v|e(?:mbed)?)\/||user\/(?:[^\/]+)\/|watch\?v=|embed\/|shorts\/)|youtu\.be\/)([^"&?\/\s]{11})/i,
        facebook: /facebook\.com\/(?:watch\/?\?v=[0-9]+|.+?\/videos\/[0-9]+|reel\/[0-9]+|watch\?v=[0-9]+)/i,
        instagram: /instagram\.com\/(?:p|reel|tv)\/([a-zA-Z0-9_-]+)/i,
        tiktok: /tiktok\.com\/@[^\/]+\/video\/([0-9]+)/i,
        bilibili: /bilibili\.com\/video\/(BV[a-zA-Z0-9]+)/i
    };

    function extractYouTubeId(url) {
        const match = url.match(regexRules.youtube);
        return match ? match[1] : null;
    }

    function extractInstagramId(url) {
        const match = url.match(regexRules.instagram);
        return match ? match[1] : null;
    }

    function extractTikTokId(url) {
        const match = url.match(regexRules.tiktok);
        return match ? match[1] : null;
    }

    function extractBilibiliId(url) {
        const match = url.match(regexRules.bilibili);
        return match ? match[1] : null;
    }

    function extractTwitchChannel(urlOrText) {
        if (urlOrText.includes('twitch.tv/')) {
            const parts = urlOrText.split('twitch.tv/');
            if (parts[1]) {
                return parts[1].split('/')[0].split('?')[0];
            }
        }
        return urlOrText.trim().replace('@', '');
    }

    function extractKickChannel(urlOrText) {
        if (urlOrText.includes('kick.com/')) {
            const parts = urlOrText.split('kick.com/');
            if (parts[1]) {
                return parts[1].split('/')[0].split('?')[0];
            }
        }
        return urlOrText.trim().replace('@', '');
    }


    // --- 4. Dynamic Iframe Grid Builder & Optimizer ---
    function renderViewportGrid(toolType, rawInput, count, ratio = '16/9') {
        if (!mainVideoGrid) return;
        
        mainVideoGrid.innerHTML = '';
        mainVideoGrid.className = 'video-grid animate-fade-in';
        
        let embedUrl = '';
        let isBrowser2 = false;
        
        // Setup cache buster and autoplay variables based on state
        const cacheBuster = `&t_session=${Date.now()}_${Math.random().toString(36).substr(2, 5)}`;
        const autoPlayVal = state.isMuted === 1 ? 1 : 0;
        const muteVal = state.isMuted === 1 ? 1 : 0;

        switch(toolType) {
            case 'multi-live':
                if (rawInput.includes('twitch.tv') || !rawInput.includes('http')) {
                    const chan = extractTwitchChannel(rawInput);
                    embedUrl = `https://player.twitch.tv/?channel=${chan}&parent=${window.location.hostname || 'localhost'}&muted=${muteVal === 1 ? 'true' : 'false'}${cacheBuster}`;
                } else if (rawInput.includes('kick.com')) {
                    const chan = extractKickChannel(rawInput);
                    embedUrl = `https://player.kick.com/${chan}`;
                } else {
                    const ytId = extractYouTubeId(rawInput);
                    if (ytId) {
                        embedUrl = `https://www.youtube.com/embed/${ytId}?autoplay=${autoPlayVal}&mute=${muteVal}&enablejsapi=1${cacheBuster}`;
                    } else {
                        embedUrl = rawInput;
                    }
                }
                break;

            case 'multi-shorts':
                const shortsId = extractYouTubeId(rawInput);
                if (!shortsId) return alert('Invalid YouTube Shorts link.');
                embedUrl = `https://www.youtube.com/embed/${shortsId}?autoplay=${autoPlayVal}&mute=${muteVal}&playlist=${shortsId}&loop=1&enablejsapi=1${cacheBuster}`;
                ratio = '9/16';
                break;

            case 'multi-browser':
                embedUrl = rawInput;
                break;

            case 'multi-browser-2':
                embedUrl = rawInput;
                isBrowser2 = true;
                break;

            case 'yt-views':
                const ytId = extractYouTubeId(rawInput);
                if (!ytId) return alert('Invalid YouTube video link.');
                embedUrl = `https://www.youtube.com/embed/${ytId}?autoplay=${autoPlayVal}&mute=${muteVal}&playlist=${ytId}&loop=1&enablejsapi=1${cacheBuster}`;
                break;

            case 'insta-browser':
                const instaId = extractInstagramId(rawInput);
                if (!instaId) return alert('Invalid Instagram post/reel link.');
                embedUrl = `https://www.instagram.com/p/${instaId}/embed/`;
                ratio = '9/16';
                break;

            case 'insta-live':
                embedUrl = rawInput.includes('embed') ? rawInput : `${rawInput.replace(/\/$/, '')}/embed/`;
                ratio = '9/16';
                break;

            case 'tiktok-browser':
                const tiktokId = extractTikTokId(rawInput);
                if (!tiktokId) return alert('Invalid TikTok video link.');
                embedUrl = `https://www.tiktok.com/player/v1/${tiktokId}?controls=1&music_info=0&description=0&loop=1&autoplay=${autoPlayVal}${cacheBuster}`;
                ratio = '9/16';
                break;

            case 'bilibili-browser':
                const biliId = extractBilibiliId(rawInput);
                if (!biliId) return alert('Invalid Bilibili video BV URL.');
                embedUrl = `https://player.bilibili.com/player.html?bvid=${biliId}&page=1&high_quality=1&as_wide=1&autoplay=${autoPlayVal}`;
                break;

            case 'twitch-browser':
                const twitchChan = extractTwitchChannel(rawInput);
                embedUrl = `https://player.twitch.tv/?channel=${twitchChan}&parent=${window.location.hostname || 'localhost'}&muted=${muteVal === 1 ? 'true' : 'false'}${cacheBuster}`;
                break;

            case 'kick-browser':
                const kickChan = extractKickChannel(rawInput);
                embedUrl = `https://player.kick.com/${kickChan}`;
                break;

            case 'fb-browser':
                const isFbVideo = rawInput.includes('/videos/') || rawInput.includes('/reel/') || rawInput.includes('watch') || rawInput.includes('?v=');
                if (isFbVideo) {
                    embedUrl = `https://www.facebook.com/plugins/video.php?href=${encodeURIComponent(rawInput)}&show_text=0&autoplay=${autoPlayVal}&mute=${muteVal}${cacheBuster}`;
                } else {
                    // Profile or Page embed plugin
                    embedUrl = `https://www.facebook.com/plugins/page.php?href=${encodeURIComponent(rawInput)}&tabs=timeline&width=500&height=500&small_header=false&adapt_container_width=true&hide_cover=false&show_facepile=true${cacheBuster}`;
                }
                break;
        }

        // Aspect Ratio checks
        ratio = state.aspectRatio; // Override default ratio with user selected aspect ratio
        if (ratio === '9/16') {
            mainVideoGrid.classList.add('ratio-9-16');
        } else {
            mainVideoGrid.classList.add('ratio-16-9');
        }

        // Render Cards
        if (state.launchMode === 'popup') {
            mainVideoGrid.innerHTML = '';
            mainVideoGrid.className = 'video-grid animate-fade-in grid-cols-1';
            
            // Build actual watch links to ensure high view counting rate
            let watchUrl = rawInput;
            const ytId = extractYouTubeId(rawInput);
            if (ytId) {
                watchUrl = `https://www.youtube.com/watch?v=${ytId}`;
            }

            for (let i = 0; i < count; i++) {
                const width = 480;
                const height = 360;
                const left = (i % 4) * 150 + 100;
                const top = Math.floor(i / 4) * 150 + 100;
                const uniqueUrl = watchUrl.includes('?') ? `${watchUrl}&t_session=${i}` : `${watchUrl}?t_session=${i}`;
                window.open(uniqueUrl, `_blank`, `width=${width},height=${height},left=${left},top=${top},resizable=yes,scrollbars=yes`);
            }

            // Print local instructions card
            const confirmCard = document.createElement('div');
            confirmCard.className = 'platform-guide-box border-success border-glow';
            confirmCard.style.padding = '2rem';
            confirmCard.style.textAlign = 'center';
            confirmCard.innerHTML = `
                <i class="fa-solid fa-circle-check" style="color: var(--success-color); font-size: 2.25rem; margin-bottom: 0.75rem;"></i>
                <h4 style="margin: 0; font-size: 15px; color: #ffffff;">Launched ${count} Real Video Windows!</h4>
                <p style="margin: 0.5rem 0; color: var(--text-secondary); font-size: 12px; line-height: 1.6;">
                    To maximize view counting, make sure you:
                    <br>1. Click <strong>"Allow Popups"</strong> in your browser address bar if the windows did not open.
                    <br>2. <strong>Do not mute the video sound completely</strong> inside the player (YouTube filters muted plays).
                    <br>3. Use a <strong>VPN/Proxy</strong> to rotate your IP address when running multiple loops (YouTube limits views per IP).
                </p>
            `;
            mainVideoGrid.appendChild(confirmCard);
        } else if (isBrowser2) {
            const viewports = [
                { name: 'Mobile (Simulator)', ratio: '9 / 16', icon: 'fa-mobile-screen' },
                { name: 'Mobile Large', ratio: '9 / 19.5', icon: 'fa-mobile-screen-button' },
                { name: 'Tablet (Simulator)', ratio: '3 / 4', icon: 'fa-tablet-screen-button' },
                { name: 'Desktop (Simulator)', ratio: '16 / 10', icon: 'fa-laptop' }
            ];
            mainVideoGrid.classList.add('grid-cols-4');
            viewports.forEach(vp => {
                const card = createViewportCard(vp.name, embedUrl, '100%', '100%', vp.icon);
                const wrapper = card.querySelector('.video-wrapper');
                if (wrapper) {
                    wrapper.style.position = 'relative';
                    wrapper.style.aspectRatio = vp.ratio;
                }
                mainVideoGrid.appendChild(card);
            });
            count = 4;
        } else {
            if (count === 1) mainVideoGrid.classList.add('grid-cols-1');
            else if (count === 2) mainVideoGrid.classList.add('grid-cols-2');
            else if (count === 3) mainVideoGrid.classList.add('grid-cols-3');
            else mainVideoGrid.classList.add('grid-cols-4');

            for (let i = 1; i <= count; i++) {
                const card = createViewportCard(`Slot #${i}`, embedUrl);
                mainVideoGrid.appendChild(card);
            }
        }

        state.activeGridUrl = rawInput;
        state.activeGridType = toolType;

        if (dynamicResultsCard) dynamicResultsCard.classList.remove('hidden');
        if (viewportStatusText) viewportStatusText.textContent = `${count} Active Frames`;
        if (dynamicResultsCard) dynamicResultsCard.scrollIntoView({ behavior: 'smooth' });
    }

    function createViewportCard(title, src, width = '100%', height = '100%', icon = 'fa-display') {
        const card = document.createElement('div');
        card.className = 'video-frame-card';

        if (width !== '100%') {
            card.classList.add('device-viewport');
            card.style.width = width;
            card.style.maxWidth = '100%';
        }

        card.innerHTML = `
            <div class="frame-controls">
                <div class="frame-info">
                    <i class="fa-solid ${icon}"></i>
                    <span>${title}</span>
                </div>
                <div class="frame-actions">
                    <button class="action-icon-btn btn-frame-reload" title="Reload Frame">
                        <i class="fa-solid fa-rotate-right"></i>
                    </button>
                    <button class="action-icon-btn btn-frame-embed" title="Copy Embed Code">
                        <i class="fa-solid fa-code"></i>
                    </button>
                    <button class="action-icon-btn btn-frame-delete" title="Remove Frame">
                        <i class="fa-solid fa-trash-can"></i>
                    </button>
                </div>
            </div>
            <div class="video-wrapper">
                <iframe src="${src}" scrolling="no" frameborder="0" allowfullscreen="true" allow="autoplay; encrypted-media; picture-in-picture; web-share"></iframe>
            </div>
        `;

        const iframe = card.querySelector('iframe');
        
        // DETECT LOCAL DEVELOPMENT & TRUSTED PLATFORM DOMAINS
        const isLocalDev = window.location.protocol === 'file:' || 
                           window.location.hostname === 'localhost' || 
                           window.location.hostname === '127.0.0.1';
        
        const isTrustedEmbed = src.includes('youtube.com') || 
                               src.includes('youtube-nocookie.com') || 
                               src.includes('youtu.be') || 
                               src.includes('player.twitch.tv') || 
                               src.includes('twitch.tv') || 
                               src.includes('player.kick.com') || 
                               src.includes('kick.com') || 
                               src.includes('facebook.com') || 
                               src.includes('instagram.com') || 
                               src.includes('tiktok.com') || 
                               src.includes('bilibili.com');

        if (isLocalDev || isTrustedEmbed) {
            // Remove sandbox restriction completely for trusted platforms/local dev so players can load, track sessions, and play smoothly.
            iframe.removeAttribute('sandbox');
            iframe.setAttribute('referrerpolicy', 'no-referrer-when-downgrade');
            if (isLocalDev) {
                console.log("CreatorFlow Dev Mode: Removed strict iframe sandbox for local testing.");
            }
        } else {
            // Production Mode for general URLs: Apply strict sandbox safety
            iframe.setAttribute('referrerpolicy', 'no-referrer-when-downgrade');
            iframe.setAttribute('sandbox', 'allow-scripts allow-same-origin allow-presentation allow-popups allow-forms allow-popups-to-escape-sandbox');
        }

        if (width !== '100%') {
            const wrapper = card.querySelector('.video-wrapper');
            wrapper.style.aspectRatio = 'auto';
            wrapper.style.height = height;
        }

        card.querySelector('.btn-frame-reload').addEventListener('click', () => {
            iframe.src = iframe.src;
        });

        card.querySelector('.btn-frame-embed').addEventListener('click', () => {
            const embedString = `<iframe src="${src}" width="560" height="315" frameborder="0" referrerpolicy="no-referrer-when-downgrade" allowfullscreen></iframe>`;
            navigator.clipboard.writeText(embedString).then(() => {
                alert(`Embed code copied to clipboard!`);
            });
        });

        // Setup automatic play loop every 1 second
        const playInterval = setInterval(() => {
            try {
                if (iframe && iframe.contentWindow) {
                    if (src.includes('youtube.com') || src.includes('youtube-nocookie.com') || src.includes('youtu.be')) {
                        // YouTube: Play Video command
                        iframe.contentWindow.postMessage(JSON.stringify({
                            event: 'command',
                            func: 'playVideo',
                            args: ''
                        }), '*');
                    } else if (src.includes('facebook.com')) {
                        // Facebook: Play Video command
                        iframe.contentWindow.postMessage(JSON.stringify({
                            event: 'command',
                            func: 'play',
                            args: ''
                        }), '*');
                    } else if (src.includes('vimeo.com')) {
                        // Vimeo: Play Video command
                        iframe.contentWindow.postMessage(JSON.stringify({
                            method: 'play'
                        }), '*');
                    }
                }
            } catch (e) {
                // Ignore cross-origin errors if any
            }
        }, 1000);

        card.dataset.playInterval = playInterval;

        card.querySelector('.btn-frame-delete').addEventListener('click', () => {
            clearInterval(playInterval);
            card.remove();
            const currentCount = mainVideoGrid.querySelectorAll('.video-frame-card').length;
            if (currentCount === 0) {
                clearResults();
            } else if (viewportStatusText) {
                viewportStatusText.textContent = `${currentCount} Active Frames`;
            }
        });

        return card;
    }

    // --- 5. Ad-Gate countdown circle helper ---
    function triggerSecurityAdGate(callback) {
        if (!adGateModal) {
            callback();
            return;
        }
        adGateModal.classList.add('show');
        
        let count = 10;
        if (countdownNumber) countdownNumber.textContent = count;
        if (btnUnlockClose) {
            btnUnlockClose.disabled = true;
            btnUnlockClose.classList.add('disabled');
            btnUnlockClose.innerHTML = `<i class="fa-solid fa-spinner fa-spin"></i> Loading...`;
        }

        setProgress(0);

        const timer = setInterval(() => {
            count--;
            if (countdownNumber) countdownNumber.textContent = count;
            setProgress((10 - count) / 10);

            if (count <= 0) {
                clearInterval(timer);
                if (btnUnlockClose) {
                    btnUnlockClose.disabled = false;
                    btnUnlockClose.classList.remove('disabled');
                    btnUnlockClose.innerHTML = `<i class="fa-solid fa-circle-check"></i> Unlock Viewports`;
                    
                    btnUnlockClose.onclick = () => {
                        adGateModal.classList.remove('show');
                        callback();
                    };
                }
            }
        }, 1000);
    }

    function setProgress(percent) {
        if (progressIndicator) {
            const offset = circumference - (percent * circumference);
            progressIndicator.style.strokeDashoffset = offset;
        }
    }


    // --- 6. Tool Action Handlers ---

    // Multi Live
    addSafeListener('.btn-tool-action[data-action="generate-live"]', 'click', () => {
        const url = document.getElementById('live-url').value.trim();
        if (!url) return alert('Enter live stream link.');
        triggerSecurityAdGate(() => {
            renderViewportGrid('multi-live', url, state.videoCount);
        });
    });

    // Multi Shorts
    addSafeListener('.btn-tool-action[data-action="generate-shorts"]', 'click', () => {
        const url = document.getElementById('shorts-url').value.trim();
        if (!url) return alert('Enter Shorts link.');
        triggerSecurityAdGate(() => {
            renderViewportGrid('multi-shorts', url, state.videoCount, '9/16');
        });
    });

    // Multi Browser
    addSafeListener('.btn-tool-action[data-action="generate-browser"]', 'click', () => {
        const url = document.getElementById('browser-url').value.trim();
        if (!url) return alert('Enter Web URL.');
        triggerSecurityAdGate(() => {
            renderViewportGrid('multi-browser', url, state.videoCount);
        });
    });

    // Multi Browser 2.O
    addSafeListener('.btn-tool-action[data-action="generate-browser-2"]', 'click', () => {
        const url = document.getElementById('browser2-url').value.trim();
        if (!url) return alert('Enter Web URL.');
        triggerSecurityAdGate(() => {
            renderViewportGrid('multi-browser-2', url, 4);
        });
    });

    // YouTube Views
    addSafeListener('.btn-tool-action[data-action="generate-yt-views"]', 'click', () => {
        const url = document.getElementById('yt-url').value.trim();
        if (!url) return alert('Enter YouTube video URL.');
        triggerSecurityAdGate(() => {
            renderViewportGrid('yt-views', url, state.videoCount);
        });
    });

    // Instagram Browser
    addSafeListener('.btn-tool-action[data-action="generate-insta"]', 'click', () => {
        const url = document.getElementById('insta-url').value.trim();
        if (!url) return alert('Enter Instagram link.');
        triggerSecurityAdGate(() => {
            renderViewportGrid('insta-browser', url, state.videoCount, '9/16');
        });
    });

    // Instagram Live
    addSafeListener('.btn-tool-action[data-action="generate-insta-live"]', 'click', () => {
        const url = document.getElementById('insta-live-url').value.trim();
        if (!url) return alert('Enter Instagram live share link.');
        triggerSecurityAdGate(() => {
            renderViewportGrid('insta-live', url, state.videoCount, '9/16');
        });
    });

    // TikTok Browser
    addSafeListener('.btn-tool-action[data-action="generate-tiktok"]', 'click', () => {
        const url = document.getElementById('tiktok-url').value.trim();
        if (!url) return alert('Enter TikTok video URL.');
        triggerSecurityAdGate(() => {
            renderViewportGrid('tiktok-browser', url, state.videoCount, '9/16');
        });
    });

    // Bilibili Browser
    addSafeListener('.btn-tool-action[data-action="generate-bilibili"]', 'click', () => {
        const url = document.getElementById('bili-url').value.trim();
        if (!url) return alert('Enter Bilibili video BV link.');
        triggerSecurityAdGate(() => {
            renderViewportGrid('bilibili-browser', url, state.videoCount);
        });
    });

    // Twitch Browser
    addSafeListener('.btn-tool-action[data-action="generate-twitch"]', 'click', () => {
        const url = document.getElementById('twitch-url').value.trim();
        if (!url) return alert('Enter Twitch username.');
        triggerSecurityAdGate(() => {
            renderViewportGrid('twitch-browser', url, state.videoCount);
        });
    });

    // Kick Browser
    addSafeListener('.btn-tool-action[data-action="generate-kick"]', 'click', () => {
        const url = document.getElementById('kick-url').value.trim();
        if (!url) return alert('Enter Kick streamer name.');
        triggerSecurityAdGate(() => {
            renderViewportGrid('kick-browser', url, state.videoCount);
        });
    });

    // FB Browser
    addSafeListener('.btn-tool-action[data-action="generate-fb"]', 'click', () => {
        const url = document.getElementById('fb-url').value.trim();
        if (!url) return alert('Enter Facebook link.');
        triggerSecurityAdGate(() => {
            renderViewportGrid('fb-browser', url, state.videoCount);
        });
    });


    // --- 7. Creator SEO Tools Event Listeners ---

    // YouTube Video Metadata & Thumbnail Extractor
    addSafeListener('.btn-tool-action[data-action="extract-thumbnail"]', 'click', () => {
        const url = document.getElementById('thumb-url').value.trim();
        const id = extractYouTubeId(url);
        if (!id) return alert('Invalid YouTube video link.');

        const results = document.getElementById('thumbnail-results');
        if (!results) return;

        // Show loading state
        results.innerHTML = `
            <div style="text-align: center; padding: 3rem; color: var(--text-secondary);">
                <i class="fa-solid fa-spinner fa-spin" style="font-size: 2rem; margin-bottom: 0.75rem; color: var(--primary-color);"></i>
                <p style="font-size: 13px; margin: 0;">Extracting video metadata, tags, and description...</p>
            </div>
        `;
        results.classList.remove('hidden');

        // Fetch via allorigins CORS proxy
        const targetUrl = `https://www.youtube.com/watch?v=${id}`;
        fetch(`https://api.allorigins.win/get?url=${encodeURIComponent(targetUrl)}`)
            .then(res => {
                if (!res.ok) throw new Error("Failed to fetch from proxy");
                return res.json();
            })
            .then(data => {
                const html = data.contents;
                
                // Parse Title
                let title = "Unknown Title";
                const titleMatch = html.match(/<title>(.*?)<\/title>/i) || html.match(/<meta\s+property="og:title"\s+content="(.*?)"/i) || html.match(/<meta\s+name="title"\s+content="(.*?)"/i);
                if (titleMatch && titleMatch[1]) {
                    title = titleMatch[1].replace(" - YouTube", "");
                }

                // Parse Description
                let description = "";
                const descRegex = /"shortDescription":"(.*?)"/s;
                const descMatch = html.match(descRegex);
                if (descMatch && descMatch[1]) {
                    try {
                        description = JSON.parse(`"${descMatch[1]}"`);
                    } catch (e) {
                        description = descMatch[1].replace(/\\n/g, '\n').replace(/\\"/g, '"');
                    }
                } else {
                    const metaDescMatch = html.match(/<meta\s+name="description"\s+content="(.*?)"/i) || html.match(/<meta\s+property="og:description"\s+content="(.*?)"/i);
                    if (metaDescMatch && metaDescMatch[1]) {
                        description = metaDescMatch[1];
                    }
                }

                // Parse Tags/Keywords
                let tags = [];
                const keywordsMatch = html.match(/<meta\s+name="keywords"\s+content="(.*?)"/i);
                if (keywordsMatch && keywordsMatch[1]) {
                    tags = keywordsMatch[1].split(',').map(t => t.trim()).filter(t => t.length > 0);
                } else {
                    const tagRegex = /<meta\s+property="og:video:tag"\s+content="(.*?)"/gi;
                    let match;
                    while ((match = tagRegex.exec(html)) !== null) {
                        if (match[1]) tags.push(match[1].trim());
                    }
                }

                // Extract hashtags from description
                const hashtagRegex = /#[\w\u0400-\u04FF]+/g;
                const hashtags = description.match(hashtagRegex) || [];
                const uniqueHashtags = [...new Set(hashtags)];

                // Render all metadata in same screen!
                renderMetadataResults(id, title, description, tags, uniqueHashtags);
            })
            .catch(err => {
                console.error(err);
                renderMetadataResults(id, "YouTube Video (Metadata extraction failed)", "Could not retrieve the full description due to network restrictions. Please check the YouTube website directly.", [], []);
            });
    });

    function renderMetadataResults(id, title, description, tags, hashtags) {
        const results = document.getElementById('thumbnail-results');
        if (!results) return;

        const tagsString = tags.join(', ');
        const hashtagsString = hashtags.join(' ');

        results.innerHTML = `
            <style>
                .metadata-body-grid {
                    display: grid;
                    grid-template-columns: 1fr;
                    gap: 1.5rem;
                }
                @media (min-width: 768px) {
                    .metadata-body-grid {
                        grid-template-columns: 1fr 1.2fr !important;
                    }
                }
            </style>
            <div class="metadata-results-container animate-fade-in" style="display: flex; flex-direction: column; gap: 1.5rem; width: 100%; text-align: left;">
                <div class="metadata-header" style="padding-bottom: 1rem; border-bottom: 1px solid rgba(255,255,255,0.1);">
                    <span class="badge" style="background: var(--youtube-color); color: #fff; margin-bottom: 0.5rem;"><i class="fa-brands fa-youtube"></i> Metadata Extracted</span>
                    <h4 style="margin: 0; font-size: 15px; color: #ffffff; line-height: 1.4;">${title}</h4>
                </div>

                <div class="metadata-body-grid">
                    <!-- Left Side: Thumbnails -->
                    <div class="metadata-col-left" style="display: flex; flex-direction: column; gap: 1rem;">
                        <h5 style="margin: 0; font-size: 13px; color: var(--text-secondary);"><i class="fa-solid fa-image"></i> Video Thumbnails</h5>
                        <div class="thumb-download-card" style="margin-bottom: 0.5rem; width: 100%;">
                            <img src="https://img.youtube.com/vi/${id}/maxresdefault.jpg" alt="HD Thumbnail" onerror="this.src='https://img.youtube.com/vi/${id}/hqdefault.jpg'">
                            <div class="thumb-card-info">
                                <h5>Ultra High-Definition (HD 1080p)</h5>
                                <a class="btn-thumb-dl" href="https://img.youtube.com/vi/${id}/maxresdefault.jpg" target="_blank" download="maxres.jpg">Download Image</a>
                            </div>
                        </div>
                        <div class="thumb-download-card" style="margin-bottom: 0.5rem; width: 100%;">
                            <img src="https://img.youtube.com/vi/${id}/sddefault.jpg" alt="SD Thumbnail">
                            <div class="thumb-card-info">
                                <h5>Standard Quality (SD 480p)</h5>
                                <a class="btn-thumb-dl" href="https://img.youtube.com/vi/${id}/sddefault.jpg" target="_blank" download="sddefault.jpg">Download Image</a>
                            </div>
                        </div>
                        <div class="thumb-download-card" style="margin-bottom: 0.5rem; width: 100%;">
                            <img src="https://img.youtube.com/vi/${id}/hqdefault.jpg" alt="HQ Thumbnail">
                            <div class="thumb-card-info">
                                <h5>Normal Quality (HQ)</h5>
                                <a class="btn-thumb-dl" href="https://img.youtube.com/vi/${id}/hqdefault.jpg" target="_blank" download="hqdefault.jpg">Download Image</a>
                            </div>
                        </div>
                    </div>

                    <!-- Right Side: Title, Tags, Description, Hashtags -->
                    <div class="metadata-col-right" style="display: flex; flex-direction: column; gap: 1.25rem;">
                        
                        <!-- Tags Block -->
                        <div class="meta-section-box glass-panel" style="padding: 1rem; border-radius: var(--radius-md); background: rgba(255,255,255,0.03);">
                            <div style="display: flex; justify-content: space-between; align-items: center; margin-bottom: 0.75rem;">
                                <h5 style="margin: 0; font-size: 12px; color: var(--text-secondary);"><i class="fa-solid fa-tags"></i> Video Keywords/Tags (${tags.length})</h5>
                                <button class="btn-action-small" id="btn-copy-extracted-tags" style="padding: 4px 8px; font-size: 11px;"><i class="fa-solid fa-copy"></i> Copy Tags</button>
                            </div>
                            <div class="tags-badge-container" style="display: flex; flex-wrap: wrap; gap: 0.5rem; max-height: 120px; overflow-y: auto; padding: 0.25rem;">
                                ${tags.length > 0 ? tags.map(tag => `<span class="badge" style="background: rgba(255,255,255,0.08); color: var(--text-secondary); border: 1px solid rgba(255,255,255,0.08); font-size: 11px;">${tag}</span>`).join('') : '<span style="font-size: 12px; color: var(--text-muted);">No keywords found.</span>'}
                            </div>
                        </div>

                        <!-- Hashtags Block -->
                        <div class="meta-section-box glass-panel" style="padding: 1rem; border-radius: var(--radius-md); background: rgba(255,255,255,0.03);">
                            <div style="display: flex; justify-content: space-between; align-items: center; margin-bottom: 0.75rem;">
                                <h5 style="margin: 0; font-size: 12px; color: var(--text-secondary);"><i class="fa-solid fa-hashtag"></i> Video Hashtags (${hashtags.length})</h5>
                                <button class="btn-action-small" id="btn-copy-extracted-hashtags" style="padding: 4px 8px; font-size: 11px;"><i class="fa-solid fa-copy"></i> Copy Hashtags</button>
                            </div>
                            <div class="tags-badge-container" style="display: flex; flex-wrap: wrap; gap: 0.5rem; max-height: 80px; overflow-y: auto; padding: 0.25rem;">
                                ${hashtags.length > 0 ? hashtags.map(tag => `<span class="badge" style="background: rgba(255, 68, 68, 0.1); color: #ff5e5e; border: 1px solid rgba(255, 68, 68, 0.2); font-size: 11px;">${tag}</span>`).join('') : '<span style="font-size: 12px; color: var(--text-muted);">No hashtags found in description.</span>'}
                            </div>
                        </div>

                        <!-- Description Block -->
                        <div class="meta-section-box glass-panel" style="padding: 1rem; border-radius: var(--radius-md); background: rgba(255,255,255,0.03);">
                            <div style="display: flex; justify-content: space-between; align-items: center; margin-bottom: 0.75rem;">
                                <h5 style="margin: 0; font-size: 12px; color: var(--text-secondary);"><i class="fa-solid fa-file-lines"></i> Full Description</h5>
                                <button class="btn-action-small" id="btn-copy-extracted-desc" style="padding: 4px 8px; font-size: 11px;"><i class="fa-solid fa-copy"></i> Copy Description</button>
                            </div>
                            <textarea readonly style="width: 100%; height: 150px; background: rgba(0,0,0,0.2); border: 1px solid rgba(255,255,255,0.08); border-radius: var(--radius-sm); padding: 0.5rem; font-size: 11.5px; color: var(--text-secondary); font-family: monospace; resize: none; overflow-y: auto;">${description || 'No description found.'}</textarea>
                        </div>

                    </div>
                </div>
            </div>
        `;

        // Register button listeners
        const copyTagsBtn = results.querySelector('#btn-copy-extracted-tags');
        if (copyTagsBtn) {
            copyTagsBtn.addEventListener('click', () => {
                navigator.clipboard.writeText(tagsString).then(() => {
                    const originalText = copyTagsBtn.innerHTML;
                    copyTagsBtn.innerHTML = `<i class="fa-solid fa-check"></i> Copied!`;
                    setTimeout(() => { copyTagsBtn.innerHTML = originalText; }, 1500);
                });
            });
        }

        const copyHashBtn = results.querySelector('#btn-copy-extracted-hashtags');
        if (copyHashBtn) {
            copyHashBtn.addEventListener('click', () => {
                navigator.clipboard.writeText(hashtagsString).then(() => {
                    const originalText = copyHashBtn.innerHTML;
                    copyHashBtn.innerHTML = `<i class="fa-solid fa-check"></i> Copied!`;
                    setTimeout(() => { copyHashBtn.innerHTML = originalText; }, 1500);
                });
            });
        }

        const copyDescBtn = results.querySelector('#btn-copy-extracted-desc');
        if (copyDescBtn) {
            copyDescBtn.addEventListener('click', () => {
                navigator.clipboard.writeText(description).then(() => {
                    const originalText = copyDescBtn.innerHTML;
                    copyDescBtn.innerHTML = `<i class="fa-solid fa-check"></i> Copied!`;
                    setTimeout(() => { copyDescBtn.innerHTML = originalText; }, 1500);
                });
            });
        }
    }

    // YouTube Tag Generator
    addSafeListener('.btn-tool-action[data-action="generate-tags"]', 'click', () => {
        const seed = document.getElementById('tag-seed').value.trim();
        if (!seed) return alert('Enter topic seed.');

        const results = document.getElementById('tags-results');
        if (results) {
            const tagList = generateKeywordsList(seed);
            results.innerHTML = `
                <div class="tags-result-header">
                    <h4>Optimized Tags List</h4>
                    <button class="btn-copy-code" id="btn-copy-tags-all"><i class="fa-solid fa-copy"></i> Copy All Tags</button>
                </div>
                <div class="tags-pills-list">
                    ${tagList.map(t => `<span class="tag-pill">${t}</span>`).join('')}
                </div>
            `;
            results.classList.remove('hidden');

            document.getElementById('btn-copy-tags-all').addEventListener('click', () => {
                navigator.clipboard.writeText(tagList.join(', ')).then(() => {
                    alert('Copied all tags!');
                });
            });

            results.querySelectorAll('.tag-pill').forEach(pill => {
                pill.addEventListener('click', () => {
                    navigator.clipboard.writeText(pill.textContent).then(() => {
                        pill.style.borderColor = 'var(--success-color)';
                        setTimeout(() => pill.style.borderColor = '', 1000);
                    });
                });
            });
        }
    });

    // TikTok SEO Helper
    addSafeListener('.btn-tool-action[data-action="generate-tiktok-seo"]', 'click', () => {
        const seed = document.getElementById('tiktok-keyword').value.trim();
        if (!seed) return alert('Enter TikTok keyword.');

        const results = document.getElementById('tiktok-seo-results');
        if (results) {
            const tags = generateTikTokTags(seed);
            results.innerHTML = `
                <div class="tags-result-header">
                    <h4>TikTok Hashtags Generator</h4>
                    <button class="btn-copy-code" id="btn-copy-tiktok-all"><i class="fa-solid fa-copy"></i> Copy All Tags</button>
                </div>
                <div class="tags-pills-list">
                    ${tags.map(t => `<span class="tag-pill">${t}</span>`).join('')}
                </div>
            `;
            results.classList.remove('hidden');

            document.getElementById('btn-copy-tiktok-all').addEventListener('click', () => {
                navigator.clipboard.writeText(tags.join(' ')).then(() => {
                    alert('Copied hashtags!');
                });
            });
        }
    });

    function generateKeywordsList(seed) {
        let clean = seed.toLowerCase().trim();
        
        // Intercept URLs to prevent yielding tags containing URL strings
        if (clean.startsWith('http://') || clean.startsWith('https://') || clean.includes('www.')) {
            if (clean.includes('facebook.com') || clean.includes('fb.watch') || clean.includes('fb.com')) {
                return [
                    'facebook reel', 'fb reels', 'viral reels', 'reels algorithm',
                    'facebook views', 'fb views booster', 'facebook video', 'facebook marketing',
                    'get reels views', 'facebook watch', 'fb video seo', 'go viral on facebook',
                    'facebook engagement', 'social media growth', 'reels monetization'
                ];
            } else if (clean.includes('youtube.com') || clean.includes('youtu.be')) {
                return [
                    'youtube views', 'youtube seo', 'youtube growth', 'get views fast',
                    'how to grow on youtube', 'video tags generator', 'youtube algorithm hack',
                    'youtube shorts tips', 'increase watch time', 'viral youtube tags',
                    'youtube seo tutorial', 'channel optimization', 'rank youtube videos',
                    'youtube marketing', 'get subscribers fast'
                ];
            } else if (clean.includes('tiktok.com')) {
                return [
                    'tiktok viral', 'fyp', 'tiktok seo', 'tiktok trends',
                    'how to get on fyp', 'tiktok algorithm hack', 'tiktok growth tips',
                    'tiktok views booster', 'viral tiktok tags', 'tiktok search seo',
                    'tiktok marketing', 'tiktok hashtag strategy', 'tiktok video seo'
                ];
            } else {
                return [
                    'web traffic', 'seo tips', 'website views', 'increase organic traffic',
                    'google ranking hack', 'search engine optimization', 'website marketing',
                    'get web traffic', 'link building', 'digital marketing strategy',
                    'seo audit tools', 'optimize website', 'domain authority boost'
                ];
            }
        }

        const suffix = ['views booster', 'tutorial', 'tips', 'growth hack', 'free', 'seo', 'optimized', 'viral', 'reels video', 'watchtime', 'tricks', 'guide', 'monetize', 'fast', 'strategies'];
        const res = [clean];
        suffix.forEach(item => {
            res.push(`${clean} ${item}`);
            res.push(`${item} ${clean}`);
        });
        return [...new Set(res)].slice(0, 15);
    }

    function generateTikTokTags(seed) {
        let clean = seed.toLowerCase().trim();
        
        // Intercept URLs to prevent yielding tags containing URL strings
        if (clean.startsWith('http://') || clean.startsWith('https://') || clean.includes('www.')) {
            if (clean.includes('tiktok.com')) {
                return ['#fyp', '#trending', '#viral', '#tiktoktips', '#creatorhacks', '#tiktokseo', '#reelsviral', '#foryoupage', '#growthhacks', '#tiktoktrends'];
            }
        }

        const hashes = ['#fyp', '#trending', '#viral', '#foryoupage', '#tiktoktips', '#creatorhacks'];
        const cleanRaw = clean.replace(/[^a-zA-Z0-9]/g, '');
        const res = [`#${cleanRaw}`];
        hashes.forEach(tag => res.push(tag));
        res.push(`#${cleanRaw}tips`);
        res.push(`#${cleanRaw}viral`);
        res.push(`#${cleanRaw}hack`);
        return [...new Set(res)].slice(0, 10);
    }

    // --- 8. YouTube Description Generator ---
    addSafeListener('btn-generate-desc', 'click', () => {
        const title = document.getElementById('desc-title').value.trim() || 'Video Title';
        const cta = document.getElementById('desc-cta').value.trim() || 'Subscribe to my channel!';
        const about = document.getElementById('desc-about').value.trim() || 'In this video we review optimized setups and layouts.';
        const socials = document.getElementById('desc-socials').value.trim() || 'Website: https://example.com';
        
        const tags = title.toLowerCase().split(' ').filter(w => w.length > 3).map(w => `#${w.replace(/[^a-z0-9]/g, '')}`).slice(0, 3).join(' ');

        const template = `✨ ${title} ✨
---------------------------------------------------------
${about}

🔔 SUBSCRIBE & HIT THE BELL:
${cta}

📲 CONNECT WITH US:
${socials}

---------------------------------------------------------
If you enjoyed the video, please drop a like and subscribe!
${tags}`;

        const descOutput = document.getElementById('desc-output-textarea');
        const descResult = document.getElementById('desc-result-wrapper');
        if (descOutput && descResult) {
            descOutput.value = template;
            descResult.classList.remove('hidden');
        }
    });

    addSafeListener('btn-copy-desc', 'click', () => {
        const descOutput = document.getElementById('desc-output-textarea');
        if (descOutput) {
            navigator.clipboard.writeText(descOutput.value).then(() => {
                alert('Copied description template!');
            });
        }
    });

    // --- 9. QR Code Generator ---
    addSafeListener('btn-generate-qr', 'click', () => {
        const data = document.getElementById('qr-data').value.trim();
        if (!data) return alert('Enter data to encode.');

        const qrImg = document.getElementById('qr-img');
        const downloadBtn = document.getElementById('btn-download-qr');
        const qrResult = document.getElementById('qr-result-wrapper');

        if (qrImg && downloadBtn && qrResult) {
            const qrUrl = `https://api.qrserver.com/v1/create-qr-code/?size=200x200&data=${encodeURIComponent(data)}`;
            qrImg.src = qrUrl;
            downloadBtn.href = qrUrl;
            qrResult.classList.remove('hidden');
        }
    });

    // --- 10. YouTube SEO Audit Scorecard ---
    addSafeListener('btn-run-audit', 'click', () => {
        const title = document.getElementById('audit-title').value.trim();
        const tags = document.getElementById('audit-tags').value.trim();
        const desc = document.getElementById('audit-desc').value.trim();

        if (!title) return alert('Enter video title.');

        let score = 20;
        const checks = [];

        if (title.length >= 50 && title.length <= 70) {
            score += 30;
            checks.push({ ok: true, txt: `Title length is perfect (${title.length} characters).` });
        } else if (title.length > 70) {
            score += 15;
            checks.push({ ok: false, txt: `Title is too long (${title.length} chars). Keep it between 50-70 for visibility.` });
        } else {
            score += 10;
            checks.push({ ok: false, txt: `Title is too short (${title.length} chars). Make it more descriptive.` });
        }

        const tagList = tags.split(',').map(t => t.trim()).filter(t => t.length > 0);
        if (tagList.length >= 6) {
            score += 25;
            checks.push({ ok: true, txt: `Excellent tagging: ${tagList.length} relevant tags registered.` });
        } else if (tagList.length >= 2) {
            score += 15;
            checks.push({ ok: false, txt: `Tag count is low (${tagList.length} tags). Add at least 6 relevant tags.` });
        } else {
            checks.push({ ok: false, txt: `No tags added. Tags improve video search reach.` });
        }

        const wordCount = desc.split(/\s+/).filter(w => w.length > 0).length;
        if (wordCount >= 120) {
            score += 25;
            checks.push({ ok: true, txt: `Rich description text length (${wordCount} words).` });
        } else if (wordCount >= 30) {
            score += 15;
            checks.push({ ok: false, txt: `Description is short (${wordCount} words). Expand detail for YouTube crawlers.` });
        } else {
            checks.push({ ok: false, txt: `Description is empty or too brief. Include a clear video summary.` });
        }

        if (score > 100) score = 100;

        const scoreVal = document.getElementById('audit-score-val');
        const scoreCircle = scoreVal ? scoreVal.parentElement : null;
        const checklistUl = document.getElementById('audit-checklist-ul');
        const auditResult = document.getElementById('audit-result-wrapper');

        if (scoreVal && scoreCircle && checklistUl && auditResult) {
            scoreVal.textContent = score;
            scoreCircle.className = 'audit-score-circle';
            if (score >= 80) scoreCircle.classList.add('perfect');
            else if (score >= 50) scoreCircle.classList.add('good');
            else scoreCircle.classList.add('poor');

            checklistUl.innerHTML = checks.map(c => `
                <li>
                    <i class="fa-solid ${c.ok ? 'fa-circle-check' : 'fa-circle-xmark'}"></i>
                    <span>${c.txt}</span>
                </li>
            `).join('');

            auditResult.classList.remove('hidden');
        }
    });

    // --- 11. YT-Sine Checklist Planners ---
    const sineNodesContainer = document.getElementById('sine-nodes-container');
    addSafeListener('btn-add-sine', 'click', () => {
        const name = document.getElementById('sine-channel').value.trim();
        const email = document.getElementById('sine-email').value.trim();

        if (!name || !email) return alert('Enter channel details.');

        const node = {
            id: Date.now().toString(),
            name,
            email,
            tasks: { title: false, thumb: false, desc: false, tags: false, post: false }
        };

        state.sineNodes.push(node);
        localStorage.setItem('creatorflow_sine_nodes', JSON.stringify(state.sineNodes));
        
        document.getElementById('sine-channel').value = '';
        document.getElementById('sine-email').value = '';

        renderSineNodes();
    });

    function renderSineNodes() {
        if (!sineNodesContainer) return;
        sineNodesContainer.innerHTML = '';
        if (state.sineNodes.length === 0) {
            sineNodesContainer.innerHTML = `<p class="history-empty">No active YT-Sine channels saved.</p>`;
            return;
        }

        state.sineNodes.forEach(node => {
            const card = document.createElement('div');
            card.className = 'planner-node-card';
            card.innerHTML = `
                <div class="node-header">
                    <div class="node-title">
                        <h5>${node.name}</h5>
                        <p>${node.email}</p>
                    </div>
                    <button class="btn-delete-node" data-id="${node.id}"><i class="fa-solid fa-trash-can"></i> Delete</button>
                </div>
                <ul class="node-checklist">
                    <li><input type="checkbox" class="task-cb" data-task="title" ${node.tasks.title ? 'checked' : ''}> Title Optimization</li>
                    <li><input type="checkbox" class="task-cb" data-task="thumb" ${node.tasks.thumb ? 'checked' : ''}> HD Thumbnail Ready</li>
                    <li><input type="checkbox" class="task-cb" data-task="desc" ${node.tasks.desc ? 'checked' : ''}> Write Description</li>
                    <li><input type="checkbox" class="task-cb" data-task="tags" ${node.tasks.tags ? 'checked' : ''}> Tag Expansion</li>
                    <li><input type="checkbox" class="task-cb" data-task="post" ${node.tasks.post ? 'checked' : ''}> Video Uploaded</li>
                </ul>
            `;

            card.querySelector('.btn-delete-node').addEventListener('click', () => {
                state.sineNodes = state.sineNodes.filter(n => n.id !== node.id);
                localStorage.setItem('creatorflow_sine_nodes', JSON.stringify(state.sineNodes));
                renderSineNodes();
            });

            card.querySelectorAll('.task-cb').forEach(cb => {
                cb.addEventListener('change', () => {
                    const task = cb.getAttribute('data-task');
                    node.tasks[task] = cb.checked;
                    localStorage.setItem('creatorflow_sine_nodes', JSON.stringify(state.sineNodes));
                });
            });

            sineNodesContainer.appendChild(card);
        });
    }

    // --- 12. Insta-Sine Planner Checklist ---
    const instaSineNodesContainer = document.getElementById('insta-sine-nodes-container');
    addSafeListener('btn-add-insta-sine', 'click', () => {
        const handle = document.getElementById('insta-sine-handle').value.trim();
        const niche = document.getElementById('insta-sine-niche').value.trim();

        if (!handle || !niche) return alert('Enter profile handle.');

        const node = {
            id: Date.now().toString(),
            handle: handle.startsWith('@') ? handle : `@${handle}`,
            niche,
            tasks: { template: false, audio: false, hashtags: false, post: false }
        };

        state.instaSineNodes.push(node);
        localStorage.setItem('creatorflow_insta_sine_nodes', JSON.stringify(state.instaSineNodes));
        
        document.getElementById('insta-sine-handle').value = '';
        document.getElementById('insta-sine-niche').value = '';

        renderInstaSineNodes();
    });

    function renderInstaSineNodes() {
        if (!instaSineNodesContainer) return;
        instaSineNodesContainer.innerHTML = '';
        if (state.instaSineNodes.length === 0) {
            instaSineNodesContainer.innerHTML = `<p class="history-empty">No active Instagram profile planners saved.</p>`;
            return;
        }

        state.instaSineNodes.forEach(node => {
            const card = document.createElement('div');
            card.className = 'planner-node-card';
            card.innerHTML = `
                <div class="node-header">
                    <div class="node-title">
                        <h5>${node.handle}</h5>
                        <p>Niche: ${node.niche}</p>
                    </div>
                    <button class="btn-delete-node" data-id="${node.id}"><i class="fa-solid fa-trash-can"></i> Delete</button>
                </div>
                <ul class="node-checklist">
                    <li><input type="checkbox" class="task-cb" data-task="template" ${node.tasks.template ? 'checked' : ''}> Layout Setup</li>
                    <li><input type="checkbox" class="task-cb" data-task="audio" ${node.tasks.audio ? 'checked' : ''}> Audio Selection</li>
                    <li><input type="checkbox" class="task-cb" data-task="hashtags" ${node.tasks.hashtags ? 'checked' : ''}> Hashtags List</li>
                    <li><input type="checkbox" class="task-cb" data-task="post" ${node.tasks.post ? 'checked' : ''}> Posted Reel/Post</li>
                </ul>
            `;

            card.querySelector('.btn-delete-node').addEventListener('click', () => {
                state.instaSineNodes = state.instaSineNodes.filter(n => n.id !== node.id);
                localStorage.setItem('creatorflow_insta_sine_nodes', JSON.stringify(state.instaSineNodes));
                renderInstaSineNodes();
            });

            card.querySelectorAll('.task-cb').forEach(cb => {
                cb.addEventListener('change', () => {
                    const task = cb.getAttribute('data-task');
                    node.tasks[task] = cb.checked;
                    localStorage.setItem('creatorflow_insta_sine_nodes', JSON.stringify(state.instaSineNodes));
                });
            });

            instaSineNodesContainer.appendChild(card);
        });
    }

    // --- 13. Global Viewport Actions ---

    addSafeListener('btn-results-reload', 'click', () => {
        const iframes = mainVideoGrid.querySelectorAll('iframe');
        iframes.forEach(iframe => {
            iframe.src = iframe.src;
        });
    });

    addSafeListener('btn-results-clear', 'click', () => {
        if (confirm('Clear all loaded viewports?')) {
            clearResults();
        }
    });

    function clearResults() {
        if (mainVideoGrid) {
            const cards = mainVideoGrid.querySelectorAll('.video-frame-card');
            cards.forEach(card => {
                if (card.dataset.playInterval) {
                    clearInterval(parseInt(card.dataset.playInterval));
                }
            });
            mainVideoGrid.innerHTML = '';
        }
        state.activeGridUrl = '';
        state.activeGridType = '';
        if (dynamicResultsCard) dynamicResultsCard.classList.add('hidden');
    }

    // Load planners initial states
    renderSineNodes();
    renderInstaSineNodes();

});
