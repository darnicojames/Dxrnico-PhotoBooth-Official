(() => {
    const root = document.documentElement;
    try {
        root.dataset.appearance = localStorage.getItem('pssc-appearance') === 'dark' ? 'dark' : 'light';
    } catch {
        root.dataset.appearance = 'light';
    }

    document.addEventListener('DOMContentLoaded', () => {
        const toggle = document.getElementById('btnAppearance');
        const updateToggle = () => {
            const dark = root.dataset.appearance === 'dark';
            toggle.setAttribute('aria-pressed', String(dark));
            toggle.setAttribute('aria-label', `Switch to ${dark ? 'light' : 'dark'} appearance`);
            toggle.title = toggle.getAttribute('aria-label');
        };
        updateToggle();
        toggle.addEventListener('click', () => {
            root.dataset.appearance = root.dataset.appearance === 'dark' ? 'light' : 'dark';
            try {
                localStorage.setItem('pssc-appearance', root.dataset.appearance);
            } catch {
                // Appearance still works when browser storage is unavailable.
            }
            updateToggle();
        });

        const sidebar = document.getElementById('appSidebar');
        const toggleSidebarBtn = document.getElementById('btnToggleSidebar');
        if (sidebar && toggleSidebarBtn) {
            let expanded = false;
            try {
                expanded = localStorage.getItem('pssc-sidebar-expanded') === 'true';
            } catch {
                expanded = false;
            }
            const applySidebarState = () => {
                sidebar.classList.toggle('is-collapsed', !expanded);
                toggleSidebarBtn.setAttribute('aria-expanded', String(expanded));
                const label = expanded ? 'Collapse menu' : 'Expand menu';
                toggleSidebarBtn.setAttribute('aria-label', label);
                toggleSidebarBtn.title = label;
            };
            applySidebarState();
            toggleSidebarBtn.addEventListener('click', () => {
                expanded = !expanded;
                try {
                    localStorage.setItem('pssc-sidebar-expanded', String(expanded));
                } catch {}
                applySidebarState();
            });
        }

        const settingsDrawer = document.getElementById('settingsDrawer');
        const settingsDrawerBackdrop = document.getElementById('settingsDrawerBackdrop');
        const btnPulloutSettings = document.getElementById('btnPulloutSettings');
        const btnOpenSettingsDrawer = document.getElementById('btnOpenSettingsDrawer');
        const btnCloseSettingsDrawer = document.getElementById('btnCloseSettingsDrawer');
        const drawerTabs = Array.from(document.querySelectorAll('.settings-drawer-tab'));
        const drawerPanes = Array.from(document.querySelectorAll('.settings-drawer-pane'));

        const getActiveSettingsPaneId = () => {
            const activePane = drawerPanes.find(p => p.classList.contains('active'));
            return activePane ? activePane.id : 'settings-pane-audio';
        };

        const switchSettingsPane = (paneId) => {
            if (!paneId) return;
            drawerTabs.forEach(tab => {
                const match = tab.dataset.settingsPane === paneId;
                tab.classList.toggle('active', match);
                tab.setAttribute('aria-selected', String(match));
            });
            drawerPanes.forEach(pane => {
                pane.classList.toggle('active', pane.id === paneId);
            });
            document.dispatchEvent(new CustomEvent('pssc:settings-pane', { detail: { pane: paneId } }));
        };

        const setSettingsOpen = (open, targetPane) => {
            if (!settingsDrawer) return;
            if (targetPane) {
                const resolvedId = targetPane.startsWith('settings-pane-') ? targetPane : `settings-pane-${targetPane}`;
                switchSettingsPane(resolvedId);
            }
            settingsDrawer.classList.toggle('is-open', open);
            settingsDrawer.setAttribute('aria-hidden', String(!open));
            if (settingsDrawerBackdrop) {
                settingsDrawerBackdrop.classList.toggle('is-open', open);
                settingsDrawerBackdrop.setAttribute('aria-hidden', String(!open));
            }
            if (btnPulloutSettings) {
                btnPulloutSettings.classList.toggle('is-open', open);
                btnPulloutSettings.setAttribute('aria-expanded', String(open));
                btnPulloutSettings.setAttribute('aria-label', open ? 'Close settings drawer' : 'Open settings drawer');
            }
            if (btnOpenSettingsDrawer) {
                btnOpenSettingsDrawer.classList.toggle('is-active', open);
                btnOpenSettingsDrawer.setAttribute('aria-expanded', String(open));
            }
            if (open) {
                document.dispatchEvent(new CustomEvent('pssc:settings-open', { detail: { pane: getActiveSettingsPaneId() } }));
            }
        };

        window.openSettingsDrawer = (pane) => setSettingsOpen(true, pane);
        window.closeSettingsDrawer = () => setSettingsOpen(false);

        if (btnPulloutSettings) {
            btnPulloutSettings.addEventListener('click', () => {
                setSettingsOpen(!settingsDrawer.classList.contains('is-open'));
            });
        }
        if (btnOpenSettingsDrawer) {
            btnOpenSettingsDrawer.addEventListener('click', () => {
                setSettingsOpen(!settingsDrawer.classList.contains('is-open'));
            });
        }
        if (btnCloseSettingsDrawer) {
            btnCloseSettingsDrawer.addEventListener('click', () => setSettingsOpen(false));
        }
        if (settingsDrawerBackdrop) {
            settingsDrawerBackdrop.addEventListener('click', () => setSettingsOpen(false));
        }
        drawerTabs.forEach(tab => {
            tab.addEventListener('click', () => switchSettingsPane(tab.dataset.settingsPane));
        });

        const navigation = document.querySelectorAll('.nav-btn');
        document.getElementById('navBooth').setAttribute('aria-current', 'page');
        navigation.forEach(button => button.addEventListener('click', () => {
            navigation.forEach(item => item.removeAttribute('aria-current'));
            button.setAttribute('aria-current', 'page');
        }));
        document.getElementById('btnCameraSettings')?.addEventListener('click', () => {
            window.openSettingsDrawer('audio');
            setTimeout(() => document.getElementById('cameraSelect')?.focus(), 180);
        });
        document.getElementById('psdDropzone').addEventListener('keydown', event => {
            if (event.target === event.currentTarget && (event.key === 'Enter' || event.key === ' ')) {
                event.preventDefault();
                document.getElementById('psdFileInput').click();
            }
        });

        // Existing modal close handlers retain their session and playlist cleanup.
        const shell = document.querySelector('.app-shell');
        const dialogs = Array.from(document.querySelectorAll('.modal-backdrop'));
        let activeDialog = null;
        let returnFocus = null;
        const focusable = dialog => Array.from(dialog.querySelectorAll(
            'button, [href], input, select, textarea, [tabindex="0"]'
        )).filter(element => !element.disabled && element.getClientRects().length);
        const syncDialog = () => {
            const openDialog = dialogs.find(dialog => !dialog.classList.contains('hidden'));
            if (openDialog === activeDialog) return;
            if (openDialog) {
                if (!activeDialog) returnFocus = document.activeElement;
                activeDialog = openDialog;
                shell.inert = true;
                focusable(openDialog)[0]?.focus();
            } else {
                activeDialog = null;
                shell.inert = false;
                if (returnFocus?.isConnected) returnFocus.focus();
            }
        };
        const observer = new MutationObserver(syncDialog);
        dialogs.forEach(dialog => observer.observe(dialog, { attributes: true, attributeFilter: ['class'] }));
        document.addEventListener('keydown', event => {
            if (!activeDialog) {
                if (event.key === 'Escape' && settingsDrawer?.classList.contains('is-open')) {
                    event.preventDefault();
                    setSettingsOpen(false);
                }
                return;
            }
            if (event.key === 'Escape') {
                event.preventDefault();
                activeDialog.querySelector('.modal-close')?.click();
            } else if (event.key === 'Tab') {
                const items = focusable(activeDialog);
                const first = items[0];
                const last = items[items.length - 1];
                if (event.shiftKey && document.activeElement === first) {
                    event.preventDefault();
                    last?.focus();
                } else if (!event.shiftKey && document.activeElement === last) {
                    event.preventDefault();
                    first?.focus();
                }
            }
        });
    });
})();
