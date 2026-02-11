document.addEventListener('DOMContentLoaded', () => {
    // Modal Logic
    const modalTriggers = document.querySelectorAll('[data-modal]');
    const modals = document.querySelectorAll('.modal');

    function openModal(id) {
        const modal = document.getElementById(id);
        if (modal) {
            modal.classList.add('open');
            document.body.style.overflow = 'hidden';
            // Animation class for content
            const content = modal.querySelector('.modal-content');
            if (content) {
                content.style.animation = 'slideIn 0.3s ease-out forwards';
            }
        }
    }

    function closeModal(modal) {
        if (!modal) return;
        modal.classList.remove('open');
        if (!document.querySelector('.modal.open')) {
            document.body.style.overflow = '';
        }
    }

    modalTriggers.forEach(btn => {
        btn.addEventListener('click', (e) => {
            e.preventDefault();
            openModal(btn.dataset.modal);
        });
    });

    modals.forEach(modal => {
        modal.addEventListener('click', event => {
            if (event.target === modal || event.target.hasAttribute('data-close')) {
                closeModal(modal);
            }
        });
        const closeBtn = modal.querySelector('.close-modal');
        if (closeBtn) {
            closeBtn.addEventListener('click', () => closeModal(modal));
        }
    });

    document.addEventListener('keyup', event => {
        if (event.key === 'Escape') {
            const openModalEl = document.querySelector('.modal.open');
            if (openModalEl) closeModal(openModalEl);
        }
    });

    // Smooth Scroll
    document.querySelectorAll('a[href^="#"]').forEach(anchor => {
        anchor.addEventListener('click', event => {
            const targetId = anchor.getAttribute('href').substring(1);
            if (!targetId) return;
            const targetEl = document.getElementById(targetId);
            if (targetEl) {
                event.preventDefault();
                document.querySelectorAll('.modal.open').forEach(openModalEl => closeModal(openModalEl));
                targetEl.scrollIntoView({ behavior: 'smooth' });
            }
        });
    });

    // Form Feedback Helpers
    function resetFeedback(feedbackEl) {
        if (!feedbackEl) return;
        feedbackEl.hidden = true;
        feedbackEl.textContent = '';
        feedbackEl.classList.remove('success', 'error');
        delete feedbackEl.dataset.state;
    }

    function setInlineStatus(el, message = '', variant = 'info') {
        if (!el) return;
        if (!message) {
            el.hidden = true;
            el.textContent = '';
            el.classList.remove('success', 'error');
            return;
        }
        el.textContent = message;
        el.hidden = false;
        el.classList.remove('success', 'error');
        if (variant === 'success') el.classList.add('success');
        if (variant === 'error') el.classList.add('error');
    }

    // Generic Form Handler (Netlify / AJAX)
    document.querySelectorAll('form[data-endpoint]').forEach(form => {
        const endpoint = form.dataset.endpoint?.trim();
        if (!endpoint) return;
        if (form.dataset.skipAjax === 'true') return;

        const feedbackEl = form.dataset.feedbackTarget ? document.querySelector(form.dataset.feedbackTarget) : null;
        const successMessage = form.dataset.successMessage || 'Thanks! We\'ll be in touch soon.';
        const errorMessage = form.dataset.errorMessage || 'We could not submit this form. Please try again later.';
        const pendingMessage = form.dataset.pendingMessage || 'Sending…';
        const submitButton = form.querySelector('button[type="submit"]');
        const defaultButtonText = submitButton?.textContent;

        if (feedbackEl) {
            resetFeedback(feedbackEl);
            form.addEventListener('input', () => {
                if (feedbackEl.dataset.state && feedbackEl.dataset.state !== 'pending') {
                    resetFeedback(feedbackEl);
                }
            });
        }

        form.addEventListener('submit', async event => {
            event.preventDefault();
            const formData = new FormData(form);
            if (!formData.has('origin')) {
                const originValue = form.dataset.context || form.closest('section')?.id || 'homepage';
                formData.append('origin', originValue);
            }

            if (feedbackEl) {
                feedbackEl.hidden = false;
                feedbackEl.textContent = pendingMessage;
                feedbackEl.classList.remove('success', 'error');
                feedbackEl.dataset.state = 'pending';
            }

            if (submitButton) {
                submitButton.disabled = true;
                submitButton.dataset.originalText = defaultButtonText || '';
                submitButton.textContent = form.dataset.pendingText || 'Sending…';
            }

            try {
                let submitUrl = endpoint;
                let fetchOptions;

                if (endpoint === 'netlify') {
                    const actionUrl = form.getAttribute('action') || '/';
                    submitUrl = actionUrl;
                    const formName = form.getAttribute('name') || form.id || 'netlify-form';
                    if (!formData.has('form-name')) {
                        formData.set('form-name', formName);
                    }

                    const encoded = new URLSearchParams();
                    formData.forEach((value, key) => {
                        if (value instanceof File) {
                            console.warn(`File inputs are not supported in this Netlify AJAX helper (${key}).`);
                            return;
                        }
                        encoded.append(key, value);
                    });

                    fetchOptions = {
                        method: 'POST',
                        headers: {
                            'Content-Type': 'application/x-www-form-urlencoded'
                        },
                        body: encoded.toString()
                    };
                } else {
                    fetchOptions = {
                        method: 'POST',
                        headers: { Accept: 'application/json' },
                        body: formData
                    };
                }

                const response = await fetch(submitUrl, fetchOptions);
                if (!response.ok) {
                    throw new Error(`Form request failed: ${response.status}`);
                }

                form.reset();
                if (feedbackEl) {
                    feedbackEl.textContent = successMessage;
                    feedbackEl.classList.add('success');
                    feedbackEl.classList.remove('error');
                    feedbackEl.dataset.state = 'success';
                    feedbackEl.hidden = false;
                } else {
                    alert(successMessage);
                }

                const gtagEvent = form.dataset.gtagEvent;
                if (gtagEvent && typeof gtag === 'function') {
                    gtag('event', gtagEvent, {
                        form_id: form.id || form.getAttribute('name') || 'anonymous-form',
                        form_label: form.dataset.gtagLabel || undefined,
                        location: form.closest('section')?.id || 'global'
                    });
                }
            } catch (error) {
                console.error('Form submission failed', error);
                if (feedbackEl) {
                    feedbackEl.textContent = errorMessage;
                    feedbackEl.classList.add('error');
                    feedbackEl.classList.remove('success');
                    feedbackEl.dataset.state = 'error';
                    feedbackEl.hidden = false;
                } else {
                    alert(errorMessage);
                }
            } finally {
                if (submitButton) {
                    submitButton.disabled = false;
                    const restored = submitButton.dataset.originalText || defaultButtonText || submitButton.textContent;
                    submitButton.textContent = restored;
                    delete submitButton.dataset.originalText;
                }
            }
        });
    });


    // --- German Tax Calculator ---
    const taxForm = document.getElementById('tax-calculator-form');
    const taxResults = document.getElementById('tax-results');
    const taxClassSelect = document.getElementById('tax-class');
    const taxClassNote = document.getElementById('tax-class-note');
    const taxGrossInput = document.getElementById('tax-gross');
    const taxStateSelect = document.getElementById('tax-state');
    const taxAgeInput = document.getElementById('tax-age');
    const healthSelect = document.getElementById('health-insurance');
    const hiAddonInput = document.getElementById('tax-hi-addon');
    const hiAddonLabel = document.getElementById('tax-hi-addon-label');
    const hiAddonHelp = document.getElementById('tax-hi-addon-help');
    const pensionSelect = document.getElementById('pension-insurance');
    const unemploymentSelect = document.getElementById('unemployment-insurance');

    const periodRadios = document.getElementsByName('tax-period');
    const childrenRadios = document.getElementsByName('tax-children');
    const churchRadios = document.getElementsByName('church-tax-option');

    const resultFields = {
        netMonth: document.getElementById('result-net-month'),
        netYear: document.getElementById('result-net-annual'),
        grossPeriod: document.getElementById('result-gross-period'),
        grossYear: document.getElementById('result-gross-annual'),
        taxable: document.getElementById('result-taxable'),
        incomeTax: document.getElementById('result-income-tax'),
        solidarity: document.getElementById('result-solidarity'),
        church: document.getElementById('result-church-tax'),
        totalTax: document.getElementById('result-total-tax'),
        health: document.getElementById('result-health'),
        care: document.getElementById('result-care'),
        pension: document.getElementById('result-pension'),
        unemployment: document.getElementById('result-unemployment'),
        socialTotal: document.getElementById('result-social-total')
    };

    function formatCurrency(amount) {
        return new Intl.NumberFormat('de-DE', {
            style: 'currency',
            currency: 'EUR',
            minimumFractionDigits: 2,
            maximumFractionDigits: 2
        }).format(amount);
    }

    function resetTaxResults() {
        if (taxResults) taxResults.classList.add('hidden');
        if (taxClassNote) taxClassNote.classList.add('hidden');
    }

    function getSelectedValue(nodeList, fallback = null) {
        for (const node of nodeList) {
            if (node.checked) return node.value;
        }
        return fallback;
    }

    const TAX_CLASS_RULES = {
        '1': { allowance: 0, factor: 1, note: 'Standard allowances for single taxpayers (Tax Class 1).' },
        '2': { allowance: 4260, factor: 1, note: 'Includes the single-parent relief amount of €4,260 per year.' },
        '3': { allowance: 11604, factor: 0.92, note: 'Assumes you benefit from the doubled basic allowance in a Class 3/5 split.' },
        '4': { allowance: 0, factor: 1, note: 'Best for married couples with similar income splitting allowances evenly.' },
        '5': { allowance: -4000, factor: 1.18, note: 'Higher withholding designed to pair with a Class 3 partner.' },
        '6': { allowance: -11604, factor: 1.28, note: 'Second employment without basic allowance; includes surcharges applied in Class 6.' }
    };

    const STATE_CHURCH_RATES = {
        'Baden-Württemberg': 0.08,
        'Bayern': 0.08,
        'Saxony': 0.09
    };

    const SOCIAL_LIMITS = {
        pension: 90600,
        unemployment: 90600,
        health: 62100,
        care: 62100
    };

    const CHILD_ALLOWANCES = {
        default: 4476,
        class3: 8952
    };

    function calculateBaseIncomeTax(income) {
        if (income <= 11604) {
            return 0;
        } else if (income <= 17004) {
            const y = (income - 11604) / 10000;
            return (1088.84 * y + 1700.84) * y;
        } else if (income <= 66760) {
            const z = (income - 17004) / 10000;
            return (181.19 * z + 1700.84) * z + 1088.84;
        } else if (income <= 277825) {
            return 0.42 * income - 11080.80;
        }
        return 0.45 * income - 19415.55;
    }

    function calculateIncomeTaxByClass(income, taxClass, { hasChildren = false } = {}) {
        const rule = TAX_CLASS_RULES[taxClass] || TAX_CLASS_RULES['1'];
        const childAllowance = hasChildren ? (taxClass === '3' ? CHILD_ALLOWANCES.class3 : CHILD_ALLOWANCES.default) : 0;
        const adjustedIncome = Math.max(0, income - rule.allowance - childAllowance);
        const baseTax = calculateBaseIncomeTax(adjustedIncome);
        return Math.max(0, baseTax * rule.factor);
    }

    function calculateSocialContributions({
        annualGross,
        healthType,
        hiAddon,
        state,
        age,
        hasChildren,
        pensionOption,
        unemploymentOption
    }) {
        const contributions = { health: 0, care: 0, pension: 0, unemployment: 0 };

        const pensionBase = Math.min(annualGross, SOCIAL_LIMITS.pension);
        if (pensionOption === 'statutory') {
            contributions.pension = pensionBase * 0.093;
        }

        const unemploymentBase = Math.min(annualGross, SOCIAL_LIMITS.unemployment);
        if (unemploymentOption === 'statutory') {
            contributions.unemployment = unemploymentBase * 0.013;
        }

        if (healthType === 'statutory') {
            const healthBase = Math.min(annualGross, SOCIAL_LIMITS.health);
            const addonPercent = Number.isFinite(hiAddon) ? hiAddon : 1.3;
            const healthRate = 0.073 + addonPercent / 200;
            contributions.health = healthBase * healthRate;

            const careBase = Math.min(annualGross, SOCIAL_LIMITS.care);
            let careRate = state === 'Saxony' ? 0.022 : 0.017;
            if (age >= 23 && !hasChildren) {
                careRate += 0.0035;
            }
            contributions.care = careBase * careRate;
        } else {
            const monthlyPremium = Number.isFinite(hiAddon) ? hiAddon : 450;
            contributions.health = monthlyPremium * 12;
        }

        contributions.total = contributions.health + contributions.care + contributions.pension + contributions.unemployment;
        return contributions;
    }

    if (taxClassSelect) {
        taxClassSelect.addEventListener('change', resetTaxResults);
    }

    if (healthSelect && hiAddonLabel && hiAddonHelp) {
        const updateHealthInputState = () => {
            const isPrivate = healthSelect.value === 'private';
            if (isPrivate) {
                hiAddonLabel.textContent = hiAddonLabel.dataset.privateLabel;
                hiAddonInput.placeholder = 'e.g., 450';
                hiAddonHelp.textContent = 'Enter your monthly private insurance premium (employee share).';
            } else {
                hiAddonLabel.textContent = hiAddonLabel.dataset.statLabel;
                hiAddonInput.placeholder = 'e.g., 1.3';
                hiAddonHelp.textContent = 'Average Krankenkasse add-on rate shared with employer.';
            }
            resetTaxResults();
        };
        updateHealthInputState();
        healthSelect.addEventListener('change', updateHealthInputState);
    }

    taxGrossInput?.addEventListener('input', resetTaxResults);
    hiAddonInput?.addEventListener('input', resetTaxResults);

    Array.from(periodRadios).forEach(radio => radio.addEventListener('change', resetTaxResults));
    Array.from(childrenRadios).forEach(radio => radio.addEventListener('change', resetTaxResults));
    Array.from(churchRadios).forEach(radio => radio.addEventListener('change', resetTaxResults));
    taxStateSelect?.addEventListener('change', resetTaxResults);
    taxAgeInput?.addEventListener('input', () => {
        if (!taxResults?.classList.contains('hidden')) {
            resetTaxResults();
        }
    });

    if (taxForm) {
        taxForm.addEventListener('submit', event => {
            event.preventDefault();
            const grossValue = parseFloat(taxGrossInput.value);
            const period = getSelectedValue(periodRadios, 'month');
            const taxClass = taxClassSelect ? taxClassSelect.value : '1';
            const hasChildren = getSelectedValue(childrenRadios) === 'yes';
            const churchSelected = getSelectedValue(churchRadios) === 'yes';
            const state = taxStateSelect ? taxStateSelect.value : 'Hessen';
            const age = parseInt(taxAgeInput.value, 10) || 30;
            const healthType = healthSelect ? healthSelect.value : 'statutory';
            let extraInput = parseFloat(String(hiAddonInput.value).replace(',', '.'));
            if (!Number.isFinite(extraInput)) {
                extraInput = healthType === 'statutory' ? 1.3 : 450;
            }
            const pensionOption = pensionSelect ? pensionSelect.value : 'statutory';
            const unemploymentOption = unemploymentSelect ? unemploymentSelect.value : 'statutory';

            if (!grossValue || grossValue <= 0) {
                alert('Please enter a valid gross salary.');
                return;
            }

            const annualGross = period === 'month' ? grossValue * 12 : grossValue;
            const contributions = calculateSocialContributions({
                annualGross,
                healthType,
                hiAddon: extraInput,
                state,
                age,
                hasChildren,
                pensionOption,
                unemploymentOption
            });

            const taxableIncome = Math.max(0, annualGross - contributions.total);
            const incomeTax = calculateIncomeTaxByClass(taxableIncome, taxClass, { hasChildren });

            let solidaritySurcharge = 0;
            if (incomeTax > 17542.8) {
                solidaritySurcharge = incomeTax * 0.055;
            } else if (incomeTax > 16956) {
                solidaritySurcharge = (incomeTax - 16956) * 0.055;
            }

            const churchRate = churchSelected ? (STATE_CHURCH_RATES[state] ?? 0.09) : 0;
            const churchTax = incomeTax * churchRate;
            const totalTax = incomeTax + solidaritySurcharge + churchTax;

            const annualNet = annualGross - contributions.total - totalTax;
            const monthlyNet = annualNet / 12;

            if (resultFields.netMonth) resultFields.netMonth.textContent = formatCurrency(monthlyNet);
            if (resultFields.netYear) resultFields.netYear.textContent = formatCurrency(annualNet);
            if (resultFields.grossPeriod) {
                const periodGross = period === 'month' ? `${formatCurrency(grossValue)} / Monat` : `${formatCurrency(annualGross)} / Jahr`;
                resultFields.grossPeriod.textContent = periodGross;
            }
            if (resultFields.grossYear) resultFields.grossYear.textContent = formatCurrency(annualGross);
            if (resultFields.taxable) resultFields.taxable.textContent = formatCurrency(taxableIncome);
            if (resultFields.incomeTax) resultFields.incomeTax.textContent = formatCurrency(incomeTax);
            if (resultFields.solidarity) resultFields.solidarity.textContent = formatCurrency(solidaritySurcharge);
            if (resultFields.church) resultFields.church.textContent = formatCurrency(churchTax);
            if (resultFields.totalTax) resultFields.totalTax.textContent = formatCurrency(totalTax);
            if (resultFields.health) resultFields.health.textContent = formatCurrency(contributions.health);
            if (resultFields.care) resultFields.care.textContent = formatCurrency(contributions.care);
            if (resultFields.pension) resultFields.pension.textContent = formatCurrency(contributions.pension);
            if (resultFields.unemployment) resultFields.unemployment.textContent = formatCurrency(contributions.unemployment);
            if (resultFields.socialTotal) resultFields.socialTotal.textContent = formatCurrency(contributions.total);

            taxResults.classList.remove('hidden');
            if (taxClassNote) {
                const note = TAX_CLASS_RULES[taxClass]?.note;
                taxClassNote.textContent = note || '';
                taxClassNote.classList.toggle('hidden', !note);
            }

            if (typeof gtag === 'function') {
                gtag('event', 'tax_calculated', {
                    gross_period: period,
                    gross_value: grossValue,
                    tax_class: taxClass,
                    state,
                    church_tax: churchSelected,
                    children: hasChildren,
                    health_insurance: healthType
                });
            }
        });
    }

    // --- Currency Converter ---
    const currencyForm = document.getElementById('currency-form');
    const currencyLoading = document.getElementById('currency-loading');
    const currencyResult = document.getElementById('conversion-result');
    const fromSelect = document.getElementById('from-currency');
    const toSelect = document.getElementById('to-currency');
    const currencyWarning = document.getElementById('currency-warning');
    const currencyStatus = document.getElementById('currency-status');
    let exchangeRates = null;
    let lastUpdated = null;

    const currencyList = [
        'EUR', 'USD', 'GBP', 'CHF', 'JPY', 'CAD', 'AUD', 'SEK', 'NOK', 'DKK', 'PLN', 'HUF', 'CZK', 'ILS', 'CNY', 'INR', 'SGD', 'HKD', 'TRY', 'ZAR', 'MXN', 'BRL', 'NZD', 'AED', 'RUB', 'KRW', 'THB', 'SAR', 'RON', 'BGN', 'HRK', 'ISK'
    ];

    function populateCurrencySelect() {
        if (!fromSelect || !toSelect) return;
        currencyList.forEach(code => {
            const optionFrom = document.createElement('option');
            optionFrom.value = code;
            optionFrom.textContent = code;
            fromSelect.appendChild(optionFrom);

            const optionTo = optionFrom.cloneNode(true);
            toSelect.appendChild(optionTo);
        });
        fromSelect.value = 'EUR';
        toSelect.value = 'USD';
    }

    async function fetchRates() {
        if (currencyLoading) currencyLoading.classList.remove('hidden');
        try {
            setInlineStatus(currencyStatus);
            if (currencyWarning) currencyWarning.hidden = true;
            // Note: In production, consider a more reliable free API or a proxy if this hits limits often
            const response = await fetch('https://api.exchangerate.host/latest?base=EUR');
            const data = await response.json();
            if (data && data.rates) {
                exchangeRates = data.rates;
                lastUpdated = new Date(data.date + 'T12:00:00Z');
                if (currencyWarning) currencyWarning.hidden = true;
                return true;
            }
            throw new Error('Unexpected response');
        } catch (err) {
            console.error('Currency API error', err);
            exchangeRates = {
                USD: 1.08, GBP: 0.85, CHF: 0.95, JPY: 163.5, CAD: 1.47, AUD: 1.62, SGD: 1.45, HKD: 8.45
            };
            lastUpdated = new Date();
            if (currencyWarning) {
                currencyWarning.textContent = 'Live ECB rates are temporarily unavailable. Using recent averages instead.';
                currencyWarning.hidden = false;
            }
            return false;
        } finally {
            if (currencyLoading) currencyLoading.classList.add('hidden');
        }
    }

    if (currencyForm) {
        populateCurrencySelect();
        fetchRates();
        currencyForm.addEventListener('input', () => {
            setInlineStatus(currencyStatus);
        });
        fromSelect?.addEventListener('change', () => {
            currencyResult?.classList.add('hidden');
        });
        toSelect?.addEventListener('change', () => {
            currencyResult?.classList.add('hidden');
        });

        currencyForm.addEventListener('submit', async event => {
            event.preventDefault();
            const amount = parseFloat(document.getElementById('amount').value);
            const fromCurrency = fromSelect.value;
            const toCurrency = toSelect.value;

            if (!amount || amount <= 0) {
                setInlineStatus(currencyStatus, 'Please enter a valid amount greater than zero.', 'error');
                return;
            }

            if (!exchangeRates) {
                const success = await fetchRates();
                if (!success && !exchangeRates) {
                    setInlineStatus(currencyStatus, 'We could not load rates right now. Please try again shortly.', 'error');
                    return;
                }
            }

            let amountInEUR;
            if (fromCurrency === 'EUR') {
                amountInEUR = amount;
            } else if (exchangeRates[fromCurrency]) {
                amountInEUR = amount / exchangeRates[fromCurrency];
            } else {
                setInlineStatus(currencyStatus, 'Selected source currency is not supported.', 'error');
                return;
            }

            let converted;
            if (toCurrency === 'EUR') {
                converted = amountInEUR;
            } else if (exchangeRates[toCurrency]) {
                converted = amountInEUR * exchangeRates[toCurrency];
            } else {
                setInlineStatus(currencyStatus, 'Selected target currency is not supported.', 'error');
                return;
            }

            document.getElementById('result-amount-to').textContent = `${converted.toFixed(2)} ${toCurrency}`;
            const rate = converted / amount;
            document.getElementById('result-rate').textContent = `1 ${fromCurrency} = ${rate.toFixed(4)} ${toCurrency}`;
            document.getElementById('result-time').textContent = lastUpdated ? lastUpdated.toLocaleString() : 'Just now';
            currencyResult.classList.remove('hidden');
            setInlineStatus(currencyStatus, 'Conversion complete. Use the values shown below.', 'success');

            if (typeof gtag === 'function') {
                gtag('event', 'currency_converted', {
                    from_currency: fromCurrency,
                    to_currency: toCurrency
                });
            }
        });
    }

    // Ads helper
    const adSlots = document.querySelectorAll('[data-ad-slot]');
    const defaultAdMarkup = new Map();
    adSlots.forEach(slot => {
        const id = slot.dataset.adSlot;
        if (!id || defaultAdMarkup.has(id)) return;
        defaultAdMarkup.set(id, slot.innerHTML);
    });

    function applyAdOverrides(overrides = {}) {
        adSlots.forEach(slot => {
            const id = slot.dataset.adSlot;
            if (!id) return;
            const config = overrides[id];
            if (!config) return;

            if (config.html) {
                slot.innerHTML = config.html;
                return;
            }

            const labelEl = slot.querySelector('.ad-slot__label');
            if (labelEl && config.label) {
                labelEl.textContent = config.label;
            }

            const bodyEl = slot.querySelector('.ad-slot__text');
            if (bodyEl && config.body) {
                bodyEl.innerHTML = config.body;
            }

            const ctaEl = slot.querySelector('.ad-slot__cta');
            if (ctaEl && config.cta) {
                ctaEl.innerHTML = config.cta;
            }
        });
    }

    applyAdOverrides(window.__FES_ADS__ || {});

    window.refreshFESAds = overrides => {
        adSlots.forEach(slot => {
            const id = slot.dataset.adSlot;
            if (!id || !defaultAdMarkup.has(id)) return;
            slot.innerHTML = defaultAdMarkup.get(id);
        });
        const next = overrides || window.__FES_ADS__ || {};
        applyAdOverrides(next);
    };
});
