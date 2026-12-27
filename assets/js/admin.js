document.addEventListener('submit', (event) => {
    const message = event.target.dataset.confirm;
    if (message && !window.confirm(message)) {
        event.preventDefault();
    }
});

const groupSelect = document.querySelector('[data-match-group]');
if (groupSelect) {
    const teamSelects = document.querySelectorAll('[data-group-filter]');
    const phaseSelect = document.querySelector('[data-match-phase]');

    const updateMatchOptions = () => {
        const selectedGroup = groupSelect.value;
        const selectedGroupPhase = groupSelect.selectedOptions[0].dataset.groupPhase;
        const requiredPhaseType = selectedGroupPhase === 'group' ? 'group' : 'knockout';

        teamSelects.forEach((select) => {
            select.value = '';
            select.querySelectorAll('option[data-group-ids]').forEach((option) => {
                const allowedGroups = option.dataset.groupIds.split(',');
                const isAllowed = allowedGroups.includes(selectedGroup);
                option.hidden = !isAllowed;
                option.disabled = !isAllowed;
            });
        });

        if (phaseSelect) {
            phaseSelect.querySelectorAll('option[data-phase-type]').forEach((option) => {
                const isAllowed = option.dataset.phaseType === requiredPhaseType;
                option.hidden = !isAllowed;
                option.disabled = !isAllowed;
            });
            const firstAllowed = phaseSelect.querySelector(`option[data-phase-type="${requiredPhaseType}"]`);
            if (firstAllowed) {
                phaseSelect.value = firstAllowed.value;
            }
        }
    };

    groupSelect.addEventListener('change', updateMatchOptions);
    updateMatchOptions();
}

document.querySelectorAll('.score-form').forEach((form) => {
    const homeScore = form.querySelector('[name="home_score"]');
    const awayScore = form.querySelector('[name="away_score"]');
    const status = form.querySelector('[name="status"]');
    const homePenalty = form.querySelector('[name="home_penalty_score"]');
    const awayPenalty = form.querySelector('[name="away_penalty_score"]');

    if (!homeScore || !awayScore || !status || !homePenalty || !awayPenalty) {
        return;
    }

    const updatePenaltyRequirement = () => {
        const tied = homeScore.value !== '' && homeScore.value === awayScore.value;
        const penaltyRequired = tied && ['scheduled', 'completed'].includes(status.value);
        homePenalty.required = penaltyRequired;
        awayPenalty.required = penaltyRequired;
        if (!penaltyRequired) {
            homePenalty.value = '';
            awayPenalty.value = '';
        }
    };

    [homeScore, awayScore, status].forEach((input) => {
        input.addEventListener('input', updatePenaltyRequirement);
        input.addEventListener('change', updatePenaltyRequirement);
    });
    updatePenaltyRequirement();
});
