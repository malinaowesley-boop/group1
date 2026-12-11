const addressApi = 'https://psgc.gitlab.io/api';
let regions = [];
let provinces = [];
let citiesMunicipalities = [];

const regionSelect = document.getElementById('region');
const provinceSelect = document.getElementById('province');
const citySelect = document.getElementById('cityMunicipality');
const barangaySelect = document.getElementById('barangay');
const classificationResult = document.getElementById('classificationResult');
const birthDateInput = document.getElementById('birthDate');

const sortByName = (items) => [...items].sort((a, b) => a.name.localeCompare(b.name));

function getLocalDateInputValue(date) {
    const year = date.getFullYear();
    const month = String(date.getMonth() + 1).padStart(2, '0');
    const day = String(date.getDate()).padStart(2, '0');
    return `${year}-${month}-${day}`;
}

birthDateInput.max = getLocalDateInputValue(new Date());

function setOptions(select, placeholder, items) {
    select.innerHTML = `<option value="">${placeholder}</option>`;
    items.forEach((item) => {
        const option = document.createElement('option');
        option.value = item.code;
        option.textContent = item.name;
        select.appendChild(option);
    });
}

function resetCityAndBarangay() {
    setOptions(citySelect, 'Select city or municipality', []);
    citySelect.disabled = true;
    setOptions(barangaySelect, 'Select city or municipality first', []);
    barangaySelect.disabled = true;
}

async function loadLocations() {
    try {
        const responses = await Promise.all([
            fetch(`${addressApi}/regions/`),
            fetch(`${addressApi}/provinces/`),
            fetch(`${addressApi}/cities-municipalities/`)
        ]);

        if (responses.some((response) => !response.ok)) {
            throw new Error('Unable to load Philippine address data.');
        }

        [regions, provinces, citiesMunicipalities] = await Promise.all(
            responses.map((response) => response.json())
        );

        setOptions(regionSelect, 'Select region', sortByName(regions));
    } catch (error) {
        setOptions(regionSelect, 'Address data unavailable', []);
        regionSelect.disabled = true;
        classificationResult.hidden = false;
        classificationResult.innerHTML =
            '<p class="error">Unable to load Philippine address data. Check your internet connection and try again.</p>';
    }
}

regionSelect.addEventListener('change', () => {
    resetCityAndBarangay();

    if (!regionSelect.value) {
        setOptions(provinceSelect, 'Select region first', []);
        provinceSelect.disabled = true;
        return;
    }

    const regionProvinces = provinces.filter((province) => province.regionCode === regionSelect.value);
    setOptions(provinceSelect, 'Select province', sortByName(regionProvinces));
    provinceSelect.disabled = false;

    const regionCities = citiesMunicipalities.filter(
        (city) => city.regionCode === regionSelect.value
    );

    if (regionProvinces.length === 0) {
        provinceSelect.disabled = true;
        provinceSelect.innerHTML = '<option value="">Not applicable</option>';
        setOptions(citySelect, 'Select city or municipality', sortByName(regionCities));
        citySelect.disabled = false;
    }
});

provinceSelect.addEventListener('change', () => {
    setOptions(barangaySelect, 'Select city or municipality first', []);
    barangaySelect.disabled = true;

    if (!provinceSelect.value) {
        resetCityAndBarangay();
        return;
    }

    const provinceCities = citiesMunicipalities.filter(
        (city) => city.provinceCode === provinceSelect.value
    );
    setOptions(citySelect, 'Select city or municipality', sortByName(provinceCities));
    citySelect.disabled = false;
});

citySelect.addEventListener('change', async () => {
    setOptions(barangaySelect, 'Loading barangays...', []);
    barangaySelect.disabled = true;

    if (!citySelect.value) return;

    try {
        const response = await fetch(`${addressApi}/cities-municipalities/${citySelect.value}/barangays/`);
        if (!response.ok) throw new Error('Unable to load barangays.');

        const barangays = await response.json();
        setOptions(barangaySelect, 'Select barangay', sortByName(barangays));
        barangaySelect.disabled = false;
    } catch (error) {
        setOptions(barangaySelect, 'Barangays unavailable', []);
    }
});

function getSelectedName(select) {
    return select.selectedOptions[0]?.textContent.trim() || '';
}

function buildAddress() {
    const street = document.getElementById('address').value.trim();
    return [
        street,
        getSelectedName(barangaySelect),
        getSelectedName(citySelect),
        provinceSelect.disabled ? '' : getSelectedName(provinceSelect),
        getSelectedName(regionSelect)
    ].filter(Boolean).join(', ');
}

loadLocations();

document.getElementById('nextBtn').addEventListener('click', async function () {
    classificationResult.hidden = false;

    const lastName = document.getElementById('lastName').value.trim();
    const firstName = document.getElementById('firstName').value.trim();
    const middleName = document.getElementById('middleName').value.trim();
    const suffix = document.getElementById('suffix').value.trim();
    const pwdIdNumber = document.getElementById('pwdIdNumber').value.trim();
    const birthDate = birthDateInput.value;
    const gender = document.getElementById('gender').value;
    const disabilityType = document.getElementById('disabilityType').value;
    const address = buildAddress();
    const contactNumber = document.getElementById('contactNumber').value.trim();

    if (!lastName || !firstName || !birthDate || !gender || !disabilityType ||
        !regionSelect.value || (!provinceSelect.disabled && !provinceSelect.value) ||
        !citySelect.value || !barangaySelect.value || !contactNumber) {
        classificationResult.innerHTML = '<p class="error">Please complete all required fields before continuing.</p>';
        return;
    }

    const birthDateParts = /^(\d{4})-(\d{2})-(\d{2})$/.exec(birthDate);
    if (!birthDateParts) {
        classificationResult.innerHTML = '<p class="error">Enter the birth date in YYYY-MM-DD format.</p>';
        return;
    }

    const birthYear = Number(birthDateParts[1]);
    const birthMonth = Number(birthDateParts[2]);
    const birthDay = Number(birthDateParts[3]);
    const dob = new Date(0);
    dob.setHours(0, 0, 0, 0);
    dob.setFullYear(birthYear, birthMonth - 1, birthDay);
    if (dob.getFullYear() !== birthYear || dob.getMonth() !== birthMonth - 1 || dob.getDate() !== birthDay) {
        classificationResult.innerHTML = '<p class="error">Enter a valid birth date.</p>';
        return;
    }

    const today = new Date();
    const todayAtMidnight = new Date(today.getFullYear(), today.getMonth(), today.getDate());
    if (dob > todayAtMidnight) {
        classificationResult.innerHTML = '<p class="error">Birth date cannot be in the future.</p>';
        return;
    }

    const escapeHtml = (value) => value
        .replace(/&/g, '&amp;')
        .replace(/</g, '&lt;')
        .replace(/>/g, '&gt;')
        .replace(/"/g, '&quot;')
        .replace(/'/g, "&#039;");

    let age = today.getFullYear() - dob.getFullYear();
    const monthDiff = today.getMonth() - dob.getMonth();
    if (monthDiff < 0 || (monthDiff === 0 && today.getDate() < dob.getDate())) {
        age--;
    }

    let ageGroup = 'Adult';
    if (age <= 12) ageGroup = 'Child';
    else if (age <= 17) ageGroup = 'Teen';
    else if (age <= 59) ageGroup = 'Adult';
    else ageGroup = 'Senior';

    const disabilityCategory = disabilityType.includes('Visual') || disabilityType.includes('Hearing') ? 'Sensory Disability' :
        disabilityType.includes('Physical') || disabilityType.includes('Multiple') ? 'Physical/Mobility Disability' :
        disabilityType.includes('Intellectual') || disabilityType.includes('Mental') ? 'Cognitive/Mental Disability' : 'Other Disability';

    const { data: insertedMember, error } = await db
        .from('pwd_members')
        .insert([{
            last_name: lastName,
            first_name: firstName,
            middle_name: middleName,
            suffix: suffix,
            ...(pwdIdNumber ? { pwd_id_number: pwdIdNumber } : {}),
            birth_date: birthDate,
            age: age,
            age_group: ageGroup,
            gender: gender,
            disability_type: disabilityType,
            disability_category: disabilityCategory,
            address: address,
            contact_number: contactNumber
        }])
        .select('id')
        .single();

    if (error) {
        classificationResult.innerHTML = `<p class="error">Database Error: ${escapeHtml(error.message)}</p>`;
        return;
    }

    if (!insertedMember || insertedMember.id === null || insertedMember.id === undefined) {
        classificationResult.innerHTML =
            '<p class="error">The member was registered, but their record ID could not be retrieved. Please contact support before continuing.</p>';
        return;
    }

    sessionStorage.setItem('pendingEducationMemberId', String(insertedMember.id));
    window.location.href = '../sample3/education.html';
});
