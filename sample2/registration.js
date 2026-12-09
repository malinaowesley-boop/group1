const addressApi = 'https://psgc.gitlab.io/api';
let regions = [];
let provinces = [];
let citiesMunicipalities = [];

const regionSelect = document.getElementById('region');
const provinceSelect = document.getElementById('province');
const citySelect = document.getElementById('cityMunicipality');
const barangaySelect = document.getElementById('barangay');

const sortByName = (items) => [...items].sort((a, b) => a.name.localeCompare(b.name));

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
        document.getElementById('classificationResult').innerHTML =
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

document.getElementById('registerBtn').addEventListener('click', async function () {
    const lastName = document.getElementById('lastName').value.trim();
    const firstName = document.getElementById('firstName').value.trim();
    const middleName = document.getElementById('middleName').value.trim();
    const suffix = document.getElementById('suffix').value.trim();
    const pwdIdNumber = document.getElementById('pwdIdNumber').value.trim();
    const birthDate = document.getElementById('birthDate').value.trim();
    const gender = document.getElementById('gender').value;
    const disabilityType = document.getElementById('disabilityType').value;
    const address = buildAddress();
    const contactNumber = document.getElementById('contactNumber').value.trim();

    if (!lastName || !firstName || !birthDate || !gender || !disabilityType ||
        !regionSelect.value || (!provinceSelect.disabled && !provinceSelect.value) ||
        !citySelect.value || !barangaySelect.value || !contactNumber) {
        document.getElementById('classificationResult').innerHTML = '<p class="error">Please complete all fields before registering.</p>';
        return;
    }

    const birthDateParts = /^(\d{4})-(\d{2})-(\d{2})$/.exec(birthDate);
    if (!birthDateParts) {
        document.getElementById('classificationResult').innerHTML = '<p class="error">Enter the birth date in YYYY-MM-DD format.</p>';
        return;
    }

    const birthYear = Number(birthDateParts[1]);
    const birthMonth = Number(birthDateParts[2]);
    const birthDay = Number(birthDateParts[3]);
    const dob = new Date(0);
    dob.setHours(0, 0, 0, 0);
    dob.setFullYear(birthYear, birthMonth - 1, birthDay);
    if (dob.getFullYear() !== birthYear || dob.getMonth() !== birthMonth - 1 || dob.getDate() !== birthDay) {
        document.getElementById('classificationResult').innerHTML = '<p class="error">Enter a valid birth date.</p>';
        return;
    }

    const fullName = [firstName, middleName, lastName, suffix].filter(Boolean).join(' ');
    const escapeHtml = (value) => value
        .replace(/&/g, '&amp;')
        .replace(/</g, '&lt;')
        .replace(/>/g, '&gt;')
        .replace(/"/g, '&quot;')
        .replace(/'/g, "&#039;");

    const today = new Date();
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

    const { error } = await db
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
        }]);

    if (error) {
        document.getElementById('classificationResult').innerHTML = `<p class="error">Database Error: ${escapeHtml(error.message)}</p>`;
        return;
    }

    document.getElementById('classificationResult').innerHTML = `
        <h3>Registration Saved to Database!</h3>
        <p><strong>Full Name:</strong> ${escapeHtml(fullName)}</p>
        ${pwdIdNumber ? `<p><strong>PWD ID Number:</strong> ${escapeHtml(pwdIdNumber)}</p>` : ''}
        <p><strong>Age / Group:</strong> ${age} (${ageGroup})</p>
        <p><strong>Gender:</strong> ${escapeHtml(gender)}</p>
        <p><strong>Disability:</strong> ${escapeHtml(disabilityType)} (${disabilityCategory})</p>
        <p><strong>Address:</strong> ${escapeHtml(address)}</p>
        <p><strong>Contact:</strong> ${escapeHtml(contactNumber)}</p>
    `;
    document.getElementById('memberForm').reset();
    setOptions(provinceSelect, 'Select region first', []);
    provinceSelect.disabled = true;
    resetCityAndBarangay();
    regionSelect.selectedIndex = 0;
});
