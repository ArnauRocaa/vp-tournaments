document.addEventListener('DOMContentLoaded', () => {
    const toggle = document.querySelector('.menu-toggle');
    const nav = document.querySelector('#main-nav');

    if (toggle && nav) {
        toggle.addEventListener('click', () => {
            const isOpen = nav.classList.toggle('is-open');
            toggle.setAttribute('aria-expanded', String(isOpen));
        });
    }

    document.querySelectorAll('[data-standings-toggle]').forEach((button) => {
        const table = document.getElementById(button.getAttribute('aria-controls'));
        if (!table) {
            return;
        }

        const extraColumns = [...table.querySelectorAll('[data-standings-extra]')];
        button.addEventListener('click', () => {
            const showDetails = button.getAttribute('aria-expanded') !== 'true';
            extraColumns.forEach((column) => {
                column.hidden = !showDetails;
            });
            button.setAttribute('aria-expanded', String(showDetails));
            button.textContent = showDetails ? 'Ver menos' : 'Ver más';
        });
    });

    const initializeTabs = (selector, tabSelector) => {
        const tabs = [...selector.querySelectorAll(tabSelector)];
        const panels = tabs.map((tab) => document.getElementById(tab.getAttribute('aria-controls')));

        if (tabs.length === 0 || panels.some((panel) => !panel)) {
            return;
        }

        const activate = (activeIndex) => {
            tabs.forEach((tab, index) => {
                const active = index === activeIndex;
                tab.setAttribute('aria-selected', String(active));
                tab.tabIndex = active ? 0 : -1;
                panels[index].hidden = !active;
            });
        };

        tabs.forEach((tab, index) => {
            tab.addEventListener('click', () => activate(index));
            tab.addEventListener('keydown', (event) => {
                let nextIndex = index;
                if (event.key === 'ArrowRight') {
                    nextIndex = (index + 1) % tabs.length;
                } else if (event.key === 'ArrowLeft') {
                    nextIndex = (index - 1 + tabs.length) % tabs.length;
                } else if (event.key === 'Home') {
                    nextIndex = 0;
                } else if (event.key === 'End') {
                    nextIndex = tabs.length - 1;
                } else {
                    return;
                }

                event.preventDefault();
                tabs[nextIndex].focus();
                activate(nextIndex);
            });
        });

        activate(0);
    };

    document.querySelectorAll('[data-edition-selector]').forEach((selector) => {
        initializeTabs(selector, '[data-edition-tab]');
    });
    document.querySelectorAll('[data-phase-selector]').forEach((selector) => {
        initializeTabs(selector, '[data-phase-tab]');
    });
});
