const searchInput = document.getElementById('memberSearch');
const memberTableBody = document.getElementById('memberTableBody');
const memberCount = document.getElementById('memberCount');
const tableFooter = document.getElementById('tableFooter');
const actionStatus = document.getElementById('memberActionStatus');
const disabilityFilter = document.getElementById('disabilityFilter');
const workFilter = document.getElementById('workFilter');
const memberSort = document.getElementById('memberSort');
const exportMembersBtn = document.getElementById('exportMembers');
const editModal = document.getElementById('editMemberModal');
const editForm = document.getElementById('editMemberForm');
const closeEditModalBtn = document.getElementById('closeEditModal');
const cancelEditBtn = document.getElementById('cancelEditBtn');
const editDisabilityTypeSelect = document.getElementById('editDisabilityType');
const editMultipleDisabilitiesReasonField = document.getElementById('editMultipleDisabilitiesReasonField');
const editMultipleDisabilitiesReasonInput = document.getElementById('editMultipleDisabilitiesReason');

const editRegionSelect = document.getElementById('editRegion');
const editProvinceSelect = document.getElementById('editProvince');
const editCitySelect = document.getElementById('editCity');
const editBarangaySelect = document.getElementById('editBarangay');
const editStreetInput = document.getElementById('editStreet');

const PSGC_BASE = 'https://psgc.gitlab.io/api';
const NCR_CODE = '130000000';

const GRADE_LABELS = {
    1: 'Grade 1',
    2: 'Grade 2',
    3: 'Grade 3',
    4: 'Grade 4',
    5: 'Grade 5',
    6: 'Grade 6',
    7: 'Grade 7',
    8: 'Grade 8',
    9: 'Grade 9',
    10: 'Grade 10',
    11: 'Grade 11',
    12: 'Grade 12',
    13: '1st Year College',
    14: '2nd Year College',
    15: '3rd Year College',
    16: '4th Year College'
};

let allMembers = [];
let expandedMemberId = null;
let displayedMatches = [];
let regionsLoaded = false;

function escapeHtml(value) {
    return String(value ?? '')
        .replace(/&/g, '&amp;')
        .replace(/</g, '&lt;')
        .replace(/>/g, '&gt;')
        .replace(/"/g, '&quot;')
        .replace(/'/g, '&#39;');
}

function displayValue(value) {
    return value === null || value === undefined || String(value).trim() === ''
        ? 'N/A'
        : String(value);
}

function formatFullName(member) {
    const middleName = member.middle_name && member.middle_name.toUpperCase() !== 'N/A'
        ? member.middle_name
        : '';
    const suffix = member.suffix && member.suffix.toUpperCase() !== 'N/A'
        ? member.suffix
        : '';
    const givenNames = [member.first_name, suffix, middleName].filter(Boolean).join(' ');
    return [member.last_name, givenNames].filter(Boolean).join(', ');
}

function calculateAgeInfo(birthDateStr) {
    if (!birthDateStr) return { age: null, ageGroup: null };

    const birthDate = new Date(birthDateStr);
    if (Number.isNaN(birthDate.getTime())) return { age: null, ageGroup: null };

    const today = new Date();
    let age = today.getFullYear() - birthDate.getFullYear();
    const monthDiff = today.getMonth() - birthDate.getMonth();
    if (monthDiff < 0 || (monthDiff === 0 && today.getDate() < birthDate.getDate())) age--;

    let ageGroup = 'Adult';
    if (age < 13) ageGroup = 'Child';
    else if (age < 18) ageGroup = 'Teen';
    else if (age >= 60) ageGroup = 'Senior';

    return { age, ageGroup };
}

function getCurrentSchoolYear() {
    const now = new Date();
    return now.getMonth() >= 5 ? now.getFullYear() : now.getFullYear() - 1;
}

function getDynamicEducation(member) {
    const baseNum = Number(member.grade_level_num);
    if (!baseNum) {
        return {
            currentGradeNum: null,
            gradeLabel: null,
            educationLevel: member.education_level || null,
            educationStatus: member.education_status || null
        };
    }

    const recordedSY = Number(member.school_year_recorded) || getCurrentSchoolYear();
    const yearsElapsed = member.education_status === 'Currently studying'
        ? Math.max(0, getCurrentSchoolYear() - recordedSY)
        : 0;

    const currentNum = baseNum + yearsElapsed;

    if (currentNum > 16) {
        return {
            currentGradeNum: 17,
            gradeLabel: 'College Graduate',
            educationLevel: 'College Graduate',
            educationStatus: member.education_status === 'Currently studying' ? 'Completed' : (member.education_status || 'Completed')
        };
    }

    let educationLevel = member.education_level;
    if (currentNum <= 6) educationLevel = 'Elementary';
    else if (currentNum <= 10) educationLevel = 'Junior High School';
    else if (currentNum <= 12) educationLevel = 'Senior High School';
    else educationLevel = 'Some College';

    return {
        currentGradeNum: currentNum,
        gradeLabel: GRADE_LABELS[currentNum] || null,
        educationLevel,
        educationStatus: member.education_status || null
    };
}

function setActionStatus(message, isError = false) {
    actionStatus.textContent = message;
    actionStatus.classList.toggle('error', isError);
}

function updateFooterDate() {
    tableFooter.textContent = 'Date: ' + new Date().toLocaleDateString('en-US', {
        year: 'numeric',
        month: 'long',
        day: 'numeric'
    });
}

function resetSelect(selectElement, placeholder, disabled = true) {
    if (!selectElement) return;
    selectElement.innerHTML = `<option value="">${placeholder}</option>`;
    selectElement.disabled = disabled;
}

function populateSelectOptions(selectElement, items, placeholder) {
    if (!selectElement) return;
    selectElement.innerHTML = `<option value="">${placeholder}</option>`;
    items
        .sort((a, b) => a.name.localeCompare(b.name))
        .forEach((item) => {
            const option = document.createElement('option');
            option.value = item.code;
            option.textContent = item.name;
            selectElement.appendChild(option);
        });
    selectElement.disabled = false;
}

async function fetchJson(url) {
    const response = await fetch(url);
    if (!response.ok) throw new Error(`Request failed (${response.status})`);
    return response.json();
}

async function loadEditRegions() {
    if (!editRegionSelect || regionsLoaded) return;
    try {
        resetSelect(editRegionSelect, 'Loading regions...', true);
        const regions = await fetchJson(`${PSGC_BASE}/regions/`);
        populateSelectOptions(editRegionSelect, regions, 'Select region');
        regionsLoaded = true;
    } catch (error) {
        resetSelect(editRegionSelect, 'Unable to load regions', true);
    }
}

async function handleRegionChange() {
    const regionCode = editRegionSelect.value;
    resetSelect(editProvinceSelect, 'Select region first', true);
    resetSelect(editCitySelect, 'Select province or region first', true);
    resetSelect(editBarangaySelect, 'Select city or municipality first', true);

    if (!regionCode) return;

    if (regionCode === NCR_CODE) {
        resetSelect(editProvinceSelect, 'Not applicable (NCR)', true);
        try {
            resetSelect(editCitySelect, 'Loading cities...', true);
            const cities = await fetchJson(`${PSGC_BASE}/regions/${regionCode}/cities-municipalities/`);
            populateSelectOptions(editCitySelect, cities, 'Select city / municipality');
        } catch (error) {
            resetSelect(editCitySelect, 'Unable to load cities', true);
        }
        return;
    }

    try {
        resetSelect(editProvinceSelect, 'Loading provinces...', true);
        const provinces = await fetchJson(`${PSGC_BASE}/regions/${regionCode}/provinces/`);
        if (provinces.length === 0) {
            resetSelect(editProvinceSelect, 'No provinces available', true);
            const cities = await fetchJson(`${PSGC_BASE}/regions/${regionCode}/cities-municipalities/`);
            populateSelectOptions(editCitySelect, cities, 'Select city / municipality');
        } else {
            populateSelectOptions(editProvinceSelect, provinces, 'Select province');
        }
    } catch (error) {
        resetSelect(editProvinceSelect, 'Unable to load provinces', true);
    }
}

async function handleProvinceChange() {
    const provinceCode = editProvinceSelect.value;
    resetSelect(editCitySelect, 'Select province or region first', true);
    resetSelect(editBarangaySelect, 'Select city or municipality first', true);

    if (!provinceCode) return;

    try {
        resetSelect(editCitySelect, 'Loading cities / municipalities...', true);
        const cities = await fetchJson(`${PSGC_BASE}/provinces/${provinceCode}/cities-municipalities/`);
        populateSelectOptions(editCitySelect, cities, 'Select city / municipality');
    } catch (error) {
        resetSelect(editCitySelect, 'Unable to load cities', true);
    }
}

async function handleCityChange() {
    const cityCode = editCitySelect.value;
    resetSelect(editBarangaySelect, 'Select city or municipality first', true);

    if (!cityCode) return;

    try {
        resetSelect(editBarangaySelect, 'Loading barangays...', true);
        const barangays = await fetchJson(`${PSGC_BASE}/cities-municipalities/${cityCode}/barangays/`);
        populateSelectOptions(editBarangaySelect, barangays, 'Select barangay');
    } catch (error) {
        resetSelect(editBarangaySelect, 'Unable to load barangays', true);
    }
}

function selectOptionByText(selectElement, text) {
    if (!selectElement || !text) return false;
    const target = text.trim().toLowerCase();
    const match = Array.from(selectElement.options).find(
        (opt) => opt.value && opt.textContent.trim().toLowerCase() === target
    );
    if (match) {
        selectElement.value = match.value;
        return true;
    }
    return false;
}

async function prefillEditAddress(addressStr) {
    await loadEditRegions();
    resetSelect(editProvinceSelect, 'Select region first', true);
    resetSelect(editCitySelect, 'Select province or region first', true);
    resetSelect(editBarangaySelect, 'Select city or municipality first', true);
    if (editRegionSelect) editRegionSelect.value = '';
    if (editStreetInput) editStreetInput.value = '';

    if (!addressStr) return;

    const parts = addressStr.split(',').map((p) => p.trim()).filter(Boolean);

    if (parts.length >= 4 && editRegionSelect) {
        const regionName = parts[parts.length - 1];
        const secondLast = parts[parts.length - 2];
        const thirdLast = parts[parts.length - 3];
        const fourthLast = parts[parts.length - 4];

        if (selectOptionByText(editRegionSelect, regionName)) {
            await handleRegionChange();

            if (editRegionSelect.value === NCR_CODE) {
                if (selectOptionByText(editCitySelect, secondLast)) {
                    await handleCityChange();
                    selectOptionByText(editBarangaySelect, thirdLast);
                    const streetParts = parts.slice(0, parts.length - 3);
                    if (editStreetInput) editStreetInput.value = streetParts.join(', ');
                    return;
                }
            } else if (parts.length >= 4 && selectOptionByText(editProvinceSelect, secondLast)) {
                await handleProvinceChange();
                if (selectOptionByText(editCitySelect, thirdLast)) {
                    await handleCityChange();
                    if (selectOptionByText(editBarangaySelect, fourthLast)) {
                        const streetParts = parts.slice(0, parts.length - 4);
                        if (editStreetInput) editStreetInput.value = streetParts.join(', ');
                        return;
                    }
                }
            }
        }
    }

    if (editStreetInput) {
        editStreetInput.value = addressStr;
    }
}

function buildComposedAddress() {
    const street = editStreetInput ? editStreetInput.value.trim() : '';
    const barangay = editBarangaySelect && editBarangaySelect.value
        ? editBarangaySelect.selectedOptions[0].textContent.trim()
        : '';
    const city = editCitySelect && editCitySelect.value
        ? editCitySelect.selectedOptions[0].textContent.trim()
        : '';
    const province = editProvinceSelect && editProvinceSelect.value
        ? editProvinceSelect.selectedOptions[0].textContent.trim()
        : '';
    const region = editRegionSelect && editRegionSelect.value
        ? editRegionSelect.selectedOptions[0].textContent.trim()
        : '';

    return [street, barangay, city, province, region].filter(Boolean).join(', ');
}

function buildDetailsElement(member) {
    const fields = [
        { label: 'Birth Date', value: member.birth_date },
        { label: 'Age Group', value: member.age_group },
        { label: 'Gender', value: member.gender },
        { label: 'Disability Category', value: member.disability_category },
        { label: 'Contact Number', value: member.contact_number },
        { label: 'Education Level', value: member.effective_education_level },
        { label: 'Grade / Year Level', value: member.effective_grade_label },
        { label: 'School Name', value: member.school_name },
        { label: 'Course / Field of Study', value: member.course },
        { label: 'Education Status', value: member.effective_education_status },
        { label: 'Year Graduated / Last Attended', value: member.education_year },
        { label: 'Work Ability', value: member.work_status },
        { label: 'Address', value: member.address, full: true },
        { label: 'Skills / Training / Certificates', value: member.skills, full: true }
    ];

    if (String(member.disability_type || '').trim().toLowerCase() === 'multiple disabilities') {
        fields.splice(4, 0, {
            label: 'Multiple Disabilities Reason',
            value: member.multiple_disabilities_reason,
            full: true
        });
    }

    const grid = document.createElement('div');
    grid.className = 'details-grid';

    fields.forEach((item) => {
        const box = document.createElement('div');
        box.className = item.full ? 'detail-box full-span' : 'detail-box';

        const label = document.createElement('span');
        label.className = 'detail-label';
        label.textContent = item.label;

        const value = document.createElement('span');
        value.className = 'detail-value';
        value.textContent = displayValue(item.value);

        box.append(label, value);
        grid.appendChild(box);
    });

    return grid;
}

async function openEditModal(member) {
    document.getElementById('editMemberId').value = member.id;
    document.getElementById('editLastName').value = member.last_name || '';
    document.getElementById('editFirstName').value = member.first_name || '';
    document.getElementById('editMiddleName').value = member.middle_name || '';
    document.getElementById('editSuffix').value = member.suffix || '';
    document.getElementById('editPwdId').value = member.pwd_id_number || '';
    document.getElementById('editBirthDate').value = member.birth_date || '';
    document.getElementById('editGender').value = member.gender || 'Male';
    editDisabilityTypeSelect.value = member.disability_type || 'Physical Disability';
    editMultipleDisabilitiesReasonInput.value = member.multiple_disabilities_reason || '';
    updateEditMultipleDisabilitiesReason();
    document.getElementById('editContactNumber').value = member.contact_number || '';
    document.getElementById('editEducationLevel').value = member.effective_education_level || '';
    document.getElementById('editEducationStatus').value = member.effective_education_status || '';
    document.getElementById('editWorkStatus').value = member.work_status || '';

    const editGradeEl = document.getElementById('editGradeLevelNum');
    if (editGradeEl) {
        const currentGrade = member.effective_grade_num && member.effective_grade_num <= 16
            ? String(member.effective_grade_num)
            : '';
        editGradeEl.value = currentGrade;
    }

    editModal.hidden = false;
    document.getElementById('editLastName').focus();

    await prefillEditAddress(member.address || '');
}

function updateEditMultipleDisabilitiesReason() {
    const hasMultipleDisabilities = editDisabilityTypeSelect.value === 'Multiple Disabilities';
    editMultipleDisabilitiesReasonField.hidden = !hasMultipleDisabilities;
    editMultipleDisabilitiesReasonInput.required = hasMultipleDisabilities;
    if (!hasMultipleDisabilities) {
        editMultipleDisabilitiesReasonInput.value = '';
    }
}

editDisabilityTypeSelect.addEventListener('change', updateEditMultipleDisabilitiesReason);

function closeEditModal() {
    editModal.hidden = true;
}

async function deleteMember(member) {
    if (!confirm(`Delete ${member.fullName}? This cannot be undone.`)) return;

    const deleteButton = document.querySelector(`[data-delete-id="${member.id}"]`);
    if (deleteButton) deleteButton.disabled = true;

    const { error } = await db
        .from('pwd_members')
        .delete()
        .eq('id', member.id);

    if (error) {
        setActionStatus(`Unable to delete member: ${error.message}`, true);
        if (deleteButton) deleteButton.disabled = false;
        return;
    }

    if (expandedMemberId === member.id) expandedMemberId = null;
    setActionStatus(`${member.fullName} was deleted.`);
    await fetchMembers();
}

editForm.addEventListener('submit', async (event) => {
    event.preventDefault();

    const memberId = Number(document.getElementById('editMemberId').value);
    const birthDateVal = document.getElementById('editBirthDate').value;
    const { age, ageGroup } = calculateAgeInfo(birthDateVal);
    const composedAddress = buildComposedAddress();

    const educationLevelVal = document.getElementById('editEducationLevel').value || null;
    const educationStatusVal = document.getElementById('editEducationStatus').value || null;
    const workStatusVal = document.getElementById('editWorkStatus').value || null;
    const disabilityTypeVal = editDisabilityTypeSelect.value;
    const multipleDisabilitiesReason = disabilityTypeVal === 'Multiple Disabilities'
        ? editMultipleDisabilitiesReasonInput.value.trim()
        : null;

    const editGradeEl = document.getElementById('editGradeLevelNum');
    const gradeLevelNumVal = editGradeEl && editGradeEl.value ? Number(editGradeEl.value) : null;
    const schoolYearRecordedVal = gradeLevelNumVal ? getCurrentSchoolYear() : null;

    const updatedMember = {
        last_name: document.getElementById('editLastName').value.trim(),
        first_name: document.getElementById('editFirstName').value.trim(),
        middle_name: document.getElementById('editMiddleName').value.trim() || null,
        suffix: document.getElementById('editSuffix').value.trim() || null,
        pwd_id_number: document.getElementById('editPwdId').value.trim() || null,
        birth_date: birthDateVal || null,
        age,
        age_group: ageGroup,
        gender: document.getElementById('editGender').value,
        disability_type: disabilityTypeVal,
        multiple_disabilities_reason: multipleDisabilitiesReason || null,
        contact_number: document.getElementById('editContactNumber').value.trim() || null,
        address: composedAddress || null,
        education_level: educationLevelVal,
        education_status: educationStatusVal,
        work_status: workStatusVal,
        grade_level_num: gradeLevelNumVal,
        school_year_recorded: schoolYearRecordedVal
    };

    const { error: memberError } = await db
        .from('pwd_members')
        .update(updatedMember)
        .eq('id', memberId);

    if (memberError) {
        setActionStatus(`Unable to update member: ${memberError.message}`, true);
        return;
    }

    const educationPayload = {
        member_id: memberId,
        education_level: educationLevelVal,
        education_status: educationStatusVal,
        work_status: workStatusVal,
        grade_level_num: gradeLevelNumVal,
        school_year_recorded: schoolYearRecordedVal
    };

    const { data: existingEducation } = await db
        .from('educational_backgrounds')
        .select('id')
        .eq('member_id', memberId)
        .maybeSingle();

    const educationResult = existingEducation
        ? await db.from('educational_backgrounds').update(educationPayload).eq('id', existingEducation.id)
        : await db.from('educational_backgrounds').insert([educationPayload]);

    if (educationResult.error) {
        setActionStatus(`Member updated, but education details failed: ${educationResult.error.message}`, true);
    } else {
        setActionStatus('Member information updated successfully.');
    }

    closeEditModal();
    await fetchMembers();
});

function updateStatistics() {
    const minors = allMembers.filter((member) => Number(member.age) < 18).length;
    const ableToWork = allMembers.filter((member) => member.work_status === 'Able to work').length;
    const disabilityTypes = new Set(
        allMembers.map((member) => member.disability_type).filter(Boolean)
    ).size;

    document.getElementById('totalMemberCount').textContent = allMembers.length;
    document.getElementById('minorMemberCount').textContent = minors;
    document.getElementById('ableMemberCount').textContent = ableToWork;
    document.getElementById('disabilityTypeCount').textContent = disabilityTypes;
}

function populateDisabilityFilter() {
    const selected = disabilityFilter.value;
    const disabilities = [...new Set(allMembers.map((member) => member.disability_type).filter(Boolean))]
        .sort((a, b) => a.localeCompare(b));

    disabilityFilter.innerHTML = '<option value="">All disabilities</option>';
    disabilities.forEach((disability) => {
        const option = document.createElement('option');
        option.value = disability;
        option.textContent = disability;
        disabilityFilter.appendChild(option);
    });
    disabilityFilter.value = disabilities.includes(selected) ? selected : '';
}

async function fetchMembers() {
    memberCount.textContent = 'Loading member records…';

    const [membersResult, educationResult] = await Promise.all([
        db.from('pwd_members').select('*').order('id', { ascending: true }),
        db.from('educational_backgrounds').select('*')
    ]);

    if (membersResult.error) {
        memberTableBody.innerHTML = '';
        memberCount.textContent = 'Database Error: ' + membersResult.error.message;
        setActionStatus('Unable to load members.', true);
        return;
    }

    const educationByMember = new Map();
    (educationResult.data || []).forEach((education) => {
        if (education.member_id !== null && education.member_id !== undefined) {
            educationByMember.set(Number(education.member_id), education);
        }
    });

    allMembers = (membersResult.data || []).map((member) => {
        const education = educationByMember.get(Number(member.id)) || {};
        const merged = {
            ...member,
            education_level: member.education_level || education.education_level || null,
            school_name: member.school_name || education.school_name || null,
            course: member.course || education.course || null,
            education_status: member.education_status || education.education_status || null,
            education_year: member.education_year || education.education_year || null,
            skills: member.skills || education.skills || null,
            work_status: member.work_status || education.work_status || null,
            work_reason: member.work_reason || education.work_reason || null,
            grade_level_num: member.grade_level_num ?? education.grade_level_num ?? null,
            school_year_recorded: member.school_year_recorded ?? education.school_year_recorded ?? null
        };

        if (merged.age === null || merged.age === undefined) {
            merged.age = calculateAgeInfo(merged.birth_date).age;
        }

        const dynamicEduc = getDynamicEducation(merged);
        return {
            ...merged,
            effective_grade_num: dynamicEduc.currentGradeNum,
            effective_grade_label: dynamicEduc.gradeLabel,
            effective_education_level: dynamicEduc.educationLevel,
            effective_education_status: dynamicEduc.educationStatus,
            fullName: formatFullName(merged)
        };
    });

    populateDisabilityFilter();
    updateStatistics();
    renderMembers();
}

function getFilteredMembers() {
    const query = searchInput.value.trim().toLocaleLowerCase();
    const disability = disabilityFilter.value;
    const workStatus = workFilter.value;

    const matches = allMembers.filter((member) => {
        if (disability && member.disability_type !== disability) return false;
        if (workStatus === 'Not recorded' && member.work_status) return false;
        if (workStatus && workStatus !== 'Not recorded' && member.work_status !== workStatus) return false;

        const searchableValues = [
            member.pwd_id_number, member.fullName, member.last_name, member.first_name,
            member.middle_name, member.suffix, member.birth_date, member.age,
            member.age_group, member.gender, member.disability_type,
            member.multiple_disabilities_reason, member.disability_category, member.address, member.contact_number,
            member.effective_education_level, member.effective_grade_label,
            member.school_name, member.course,
            member.effective_education_status, member.education_year, member.skills,
            member.work_status, member.work_reason
        ];
        return !query || searchableValues.some((value) =>
            displayValue(value).toLocaleLowerCase().includes(query)
        );
    });

    return matches.sort((a, b) => {
        switch (memberSort.value) {
            case 'name-desc':
                return b.fullName.localeCompare(a.fullName);
            case 'age-asc':
                return (a.age ?? 999) - (b.age ?? 999);
            case 'age-desc':
                return (b.age ?? -1) - (a.age ?? -1);
            case 'id-asc':
                return String(a.pwd_id_number || '').localeCompare(String(b.pwd_id_number || ''), undefined, { numeric: true });
            default:
                return a.fullName.localeCompare(b.fullName);
        }
    });
}

function getInitials(member) {
    const first = String(member.first_name || '').trim().charAt(0);
    const last = String(member.last_name || '').trim().charAt(0);
    return (first + last).toUpperCase() || 'NA';
}

function renderMembers() {
    displayedMatches = getFilteredMembers();
    memberTableBody.innerHTML = '';

    if (allMembers.length === 0) {
        memberCount.textContent = 'No members registered yet.';
    } else if (displayedMatches.length === 0) {
        memberCount.textContent = 'No members match your filters.';
    } else {
        memberCount.textContent = `Showing ${displayedMatches.length} of ${allMembers.length} registered member${allMembers.length === 1 ? '' : 's'}`;
    }

    if (displayedMatches.length === 0) {
        const emptyRow = document.createElement('tr');
        const emptyCell = document.createElement('td');
        emptyCell.colSpan = 6;
        emptyCell.className = 'admin-empty';
        emptyCell.textContent = allMembers.length ? 'Try changing the search or filters.' : 'Register a member to get started.';
        emptyRow.appendChild(emptyCell);
        memberTableBody.appendChild(emptyRow);
        return;
    }

    displayedMatches.forEach((member) => {
        const isExpanded = expandedMemberId === member.id;
        const row = document.createElement('tr');
        row.className = 'member-summary-row';

        const idCell = document.createElement('td');
        idCell.textContent = displayValue(member.pwd_id_number);

        const nameCell = document.createElement('td');
        const identity = document.createElement('div');
        identity.className = 'member-identity';
        const avatar = document.createElement('span');
        avatar.className = 'member-avatar';
        avatar.textContent = getInitials(member);
        const nameCopy = document.createElement('div');
        nameCopy.className = 'member-name-copy';
        const nameButton = document.createElement('button');
        nameButton.type = 'button';
        nameButton.className = 'member-name-btn';
        nameButton.setAttribute('aria-expanded', String(isExpanded));
        nameButton.textContent = member.fullName;
        const meta = document.createElement('span');
        meta.className = 'member-meta';
        meta.textContent = `${displayValue(member.age)} years old • ${displayValue(member.gender)}`;
        nameCopy.append(nameButton, meta);
        identity.append(avatar, nameCopy);
        nameCell.appendChild(identity);

        const disabilityCell = document.createElement('td');
        const disabilityBadge = document.createElement('span');
        disabilityBadge.className = 'member-badge';
        disabilityBadge.textContent = displayValue(member.disability_type);
        disabilityCell.appendChild(disabilityBadge);

        const educationCell = document.createElement('td');
        const educationBadge = document.createElement('span');
        educationBadge.className = 'member-badge';
        educationBadge.textContent = member.effective_grade_label
            ? `${displayValue(member.effective_education_level)} (${member.effective_grade_label})`
            : displayValue(member.effective_education_level);
        educationCell.appendChild(educationBadge);

        const workCell = document.createElement('td');
        const workBadge = document.createElement('span');
        workBadge.className = 'member-badge work-badge';
        if (member.work_status === 'Able to work') workBadge.classList.add('able');
        else if (member.work_status === 'Unable to work') workBadge.classList.add('unable');
        else workBadge.classList.add('unrecorded');
        workBadge.textContent = displayValue(member.work_status);
        workCell.appendChild(workBadge);

        const actionsCell = document.createElement('td');
        actionsCell.className = 'member-actions-cell';
        const actionWrap = document.createElement('div');
        actionWrap.className = 'action-cell';

        const editButton = document.createElement('button');
        editButton.type = 'button';
        editButton.className = 'btn-edit';
        editButton.textContent = 'Edit';
        editButton.addEventListener('click', (event) => {
            event.stopPropagation();
            openEditModal(member);
        });

        const deleteButton = document.createElement('button');
        deleteButton.type = 'button';
        deleteButton.className = 'btn-delete';
        deleteButton.dataset.deleteId = member.id;
        deleteButton.textContent = 'Delete';
        deleteButton.addEventListener('click', (event) => {
            event.stopPropagation();
            deleteMember(member);
        });

        actionWrap.append(editButton, deleteButton);
        actionsCell.appendChild(actionWrap);

        row.append(nameCell, idCell, disabilityCell, educationCell, workCell, actionsCell);
        row.addEventListener('click', () => {
            expandedMemberId = expandedMemberId === member.id ? null : member.id;
            renderMembers();
        });
        memberTableBody.appendChild(row);

        if (isExpanded) {
            const detailsRow = document.createElement('tr');
            detailsRow.className = 'member-details-row';
            const detailsCell = document.createElement('td');
            detailsCell.colSpan = 6;
            detailsCell.appendChild(buildDetailsElement(member));
            detailsRow.appendChild(detailsCell);
            memberTableBody.appendChild(detailsRow);
        }
    });
}

function exportCsv() {
    if (displayedMatches.length === 0) {
        setActionStatus('No members available to export.', true);
        return;
    }

    const headers = ['PWD ID', 'Full Name', 'Age', 'Gender', 'Disability', 'Multiple Disabilities Reason', 'Education Level', 'Grade / Year', 'Work Ability', 'Contact Number', 'Address'];
    const rows = displayedMatches.map((member) => [
        member.pwd_id_number,
        member.fullName,
        member.age,
        member.gender,
        member.disability_type,
        member.multiple_disabilities_reason,
        member.effective_education_level,
        member.effective_grade_label,
        member.work_status,
        member.contact_number,
        member.address
    ]);

    const csv = [headers, ...rows]
        .map((row) => row.map((value) => `"${String(value ?? '').replace(/"/g, '""')}"`).join(','))
        .join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `pwd-members-${new Date().toISOString().slice(0, 10)}.csv`;
    document.body.appendChild(link);
    link.click();
    link.remove();
    URL.revokeObjectURL(url);
    setActionStatus(`Exported ${displayedMatches.length} member record${displayedMatches.length === 1 ? '' : 's'}.`);
}

if (editRegionSelect) editRegionSelect.addEventListener('change', handleRegionChange);
if (editProvinceSelect) editProvinceSelect.addEventListener('change', handleProvinceChange);
if (editCitySelect) editCitySelect.addEventListener('change', handleCityChange);

closeEditModalBtn.addEventListener('click', closeEditModal);
cancelEditBtn.addEventListener('click', closeEditModal);
editModal.addEventListener('click', (event) => {
    if (event.target === editModal) closeEditModal();
});
document.addEventListener('keydown', (event) => {
    if (event.key === 'Escape' && !editModal.hidden) closeEditModal();
});
searchInput.addEventListener('input', renderMembers);
disabilityFilter.addEventListener('change', renderMembers);
workFilter.addEventListener('change', renderMembers);
memberSort.addEventListener('change', renderMembers);
exportMembersBtn.addEventListener('click', exportCsv);

updateFooterDate();
fetchMembers();