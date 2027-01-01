document.addEventListener('submit', (event) => {
    const message = event.target.dataset.confirm;
    if (message && !window.confirm(message)) {
        event.preventDefault();
    }
});

const cropDialog = document.querySelector('[data-crop-dialog]');
if (cropDialog) {
    const cropPanel = cropDialog.querySelector('.image-crop-panel');
    const cropCanvas = cropDialog.querySelector('[data-crop-canvas]');
    const cropContext = cropCanvas.getContext('2d');
    const zoomInput = cropDialog.querySelector('[data-crop-zoom]');
    const zoomValue = cropDialog.querySelector('[data-crop-zoom-value]');
    const cropError = cropDialog.querySelector('[data-crop-error]');
    const applyCropButton = cropDialog.querySelector('[data-crop-apply]');
    const stagedFiles = new WeakMap();
    let activeInput = null;
    let previousFile = null;
    let sourceImage = null;
    let sourceUrl = null;
    let previousFocus = null;
    let zoom = 1;
    let offsetX = 0;
    let offsetY = 0;
    let baseScale = 1;
    let imageScale = 1;
    let dragging = false;
    let pointerX = 0;
    let pointerY = 0;

    const clampImagePosition = (width, height) => {
        const imageWidth = sourceImage.naturalWidth * imageScale;
        const imageHeight = sourceImage.naturalHeight * imageScale;
        offsetX = Math.min(0, Math.max(width - imageWidth, offsetX));
        offsetY = Math.min(0, Math.max(height - imageHeight, offsetY));
    };

    const drawCropPreview = () => {
        if (!sourceImage || !sourceImage.complete) {
            return;
        }
        const bounds = cropCanvas.getBoundingClientRect();
        if (!bounds.width || !bounds.height) {
            return;
        }

        baseScale = Math.max(bounds.width / sourceImage.naturalWidth, bounds.height / sourceImage.naturalHeight);
        imageScale = baseScale * zoom;
        const pixelRatio = Math.min(window.devicePixelRatio || 1, 2);
        const canvasWidth = Math.round(bounds.width * pixelRatio);
        const canvasHeight = Math.round(bounds.height * pixelRatio);
        if (cropCanvas.width !== canvasWidth || cropCanvas.height !== canvasHeight) {
            cropCanvas.width = canvasWidth;
            cropCanvas.height = canvasHeight;
        }

        clampImagePosition(bounds.width, bounds.height);
        cropContext.setTransform(pixelRatio, 0, 0, pixelRatio, 0, 0);
        cropContext.clearRect(0, 0, bounds.width, bounds.height);
        cropContext.drawImage(
            sourceImage,
            offsetX,
            offsetY,
            sourceImage.naturalWidth * imageScale,
            sourceImage.naturalHeight * imageScale
        );
    };

    const restoreInputFile = () => {
        if (!activeInput) {
            return;
        }
        const transfer = new DataTransfer();
        if (previousFile) {
            transfer.items.add(previousFile);
        }
        activeInput.files = transfer.files;
    };

    const closeCropDialog = (restoreSelection) => {
        applyCropButton.disabled = false;
        stopDragging();
        if (restoreSelection) {
            restoreInputFile();
        }
        if (sourceUrl) {
            URL.revokeObjectURL(sourceUrl);
        }
        cropDialog.hidden = true;
        document.body.classList.remove('image-crop-open');
        if (previousFocus) {
            previousFocus.focus();
        }
        activeInput = null;
        previousFile = null;
        sourceImage = null;
        sourceUrl = null;
        previousFocus = null;
    };

    const showCropError = (message) => {
        cropError.textContent = message;
        cropError.hidden = false;
    };

    document.querySelectorAll('[data-image-input]').forEach((input) => {
        input.addEventListener('change', () => {
            const file = input.files && input.files[0];
            if (!file) {
                return;
            }
            if (sourceUrl) {
                URL.revokeObjectURL(sourceUrl);
            }
            activeInput = input;
            previousFile = stagedFiles.get(input) || null;
            previousFocus = input;
            cropError.textContent = '';
            cropError.hidden = true;
            zoom = 1;
            zoomInput.value = '1';
            zoomValue.value = '100%';

            sourceUrl = URL.createObjectURL(file);
            sourceImage = new Image();
            sourceImage.onload = () => {
                if (activeInput !== input) {
                    return;
                }
                cropDialog.hidden = false;
                document.body.classList.add('image-crop-open');
                const bounds = cropCanvas.getBoundingClientRect();
                baseScale = Math.max(bounds.width / sourceImage.naturalWidth, bounds.height / sourceImage.naturalHeight);
                imageScale = baseScale;
                offsetX = (bounds.width - sourceImage.naturalWidth * imageScale) / 2;
                offsetY = (bounds.height - sourceImage.naturalHeight * imageScale) / 2;
                drawCropPreview();
                cropPanel.focus();
            };
            sourceImage.onerror = () => {
                if (activeInput !== input) {
                    return;
                }
                closeCropDialog(true);
                window.alert('No se ha podido abrir esta imagen. Prueba con otro archivo JPG, PNG o WebP.');
            };
            sourceImage.src = sourceUrl;
        });
    });

    zoomInput.addEventListener('input', () => {
        if (sourceImage) {
            const bounds = cropCanvas.getBoundingClientRect();
            const focusX = (bounds.width / 2 - offsetX) / imageScale;
            const focusY = (bounds.height / 2 - offsetY) / imageScale;
            zoom = Number(zoomInput.value);
            imageScale = baseScale * zoom;
            offsetX = bounds.width / 2 - focusX * imageScale;
            offsetY = bounds.height / 2 - focusY * imageScale;
            zoomValue.value = `${Math.round(zoom * 100)}%`;
            drawCropPreview();
        }
    });

    cropCanvas.addEventListener('pointerdown', (event) => {
        if (!sourceImage) {
            return;
        }
        dragging = true;
        pointerX = event.clientX;
        pointerY = event.clientY;
        cropCanvas.setPointerCapture(event.pointerId);
        cropCanvas.classList.add('is-dragging');
    });
    cropCanvas.addEventListener('pointermove', (event) => {
        if (!dragging) {
            return;
        }
        offsetX += event.clientX - pointerX;
        offsetY += event.clientY - pointerY;
        pointerX = event.clientX;
        pointerY = event.clientY;
        drawCropPreview();
    });
    const stopDragging = () => {
        dragging = false;
        cropCanvas.classList.remove('is-dragging');
    };
    cropCanvas.addEventListener('pointerup', stopDragging);
    cropCanvas.addEventListener('pointercancel', stopDragging);

    cropDialog.querySelectorAll('[data-crop-cancel]').forEach((button) => {
        button.addEventListener('click', () => closeCropDialog(true));
    });
    cropDialog.addEventListener('click', (event) => {
        if (event.target === cropDialog) {
            closeCropDialog(true);
        }
    });
    cropDialog.addEventListener('keydown', (event) => {
        if (event.key === 'Escape') {
            event.preventDefault();
            closeCropDialog(true);
        }
    });
    window.addEventListener('resize', drawCropPreview);

    applyCropButton.addEventListener('click', () => {
        if (!activeInput || !sourceImage) {
            return;
        }
        const bounds = cropCanvas.getBoundingClientRect();
        const cropWidth = bounds.width / imageScale;
        const cropHeight = bounds.height / imageScale;
        const cropX = Math.min(sourceImage.naturalWidth - cropWidth, Math.max(0, -offsetX / imageScale));
        const cropY = Math.min(sourceImage.naturalHeight - cropHeight, Math.max(0, -offsetY / imageScale));
        const outputCanvas = document.createElement('canvas');
        outputCanvas.width = 1600;
        outputCanvas.height = 900;
        const outputContext = outputCanvas.getContext('2d');
        outputContext.fillStyle = '#080d12';
        outputContext.fillRect(0, 0, outputCanvas.width, outputCanvas.height);
        outputContext.drawImage(
            sourceImage,
            cropX,
            cropY,
            cropWidth,
            cropHeight,
            0,
            0,
            outputCanvas.width,
            outputCanvas.height
        );

        const input = activeInput;
        outputCanvas.toBlob((blob) => {
            if (activeInput !== input) {
                return;
            }
            applyCropButton.disabled = false;
            if (!blob) {
                showCropError('No se ha podido generar el recorte. Inténtalo de nuevo.');
                return;
            }
            const croppedFile = new File(
                [blob],
                `${input.files[0].name.replace(/\.[^.]+$/, '')}-recortada.jpg`,
                { type: 'image/jpeg', lastModified: Date.now() }
            );
            const transfer = new DataTransfer();
            transfer.items.add(croppedFile);
            input.files = transfer.files;
            stagedFiles.set(input, croppedFile);

            const card = input.closest('.appearance-card');
            const preview = card.querySelector('[data-image-preview]');
            const placeholder = card.querySelector('[data-image-placeholder]');
            const image = preview || document.createElement('img');
            if (preview && preview.dataset.objectUrl) {
                URL.revokeObjectURL(preview.dataset.objectUrl);
            }
            if (!preview) {
                image.className = 'appearance-preview-image';
                image.alt = `Vista previa: ${card.querySelector('h3').textContent}`;
                image.setAttribute('data-image-preview', '');
                card.querySelector('.appearance-preview').append(image);
                if (placeholder) {
                    placeholder.remove();
                }
            }
            const previewUrl = URL.createObjectURL(croppedFile);
            image.src = previewUrl;
            image.dataset.objectUrl = previewUrl;
            const removeImage = card.querySelector('input[type="checkbox"]');
            if (removeImage) {
                removeImage.checked = false;
            }
            closeCropDialog(false);
        }, 'image/jpeg', 0.9);
        applyCropButton.disabled = true;
    });
}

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
