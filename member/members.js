const searchInput = document.getElementById('memberSearch');
const memberTableBody = document.getElementById('memberTableBody');
const memberCount = document.getElementById('memberCount');
const tableFooter = document.getElementById('tableFooter');
const editModal = document.getElementById('editMemberModal');
const editForm = document.getElementById('editMemberForm');
const closeEditModalBtn = document.getElementById('closeEditModal');
const cancelEditBtn = document.getElementById('cancelEditBtn');

let allMembers = [];
let expandedMemberId = null;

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
    const cleanMiddle = member.middle_name && member.middle_name.toUpperCase() !== 'N/A' ? member.middle_name : '';
    const cleanSuffix = member.suffix && member.suffix.toUpperCase() !== 'N/A' ? member.suffix : '';
    const afterLastName = [member.first_name, cleanSuffix, cleanMiddle].filter(Boolean).join(' ');
    return member.last_name + ', ' + afterLastName;
}

function calculateAgeInfo(birthDateStr) {
    if (!birthDateStr) {
        return { age: null, ageGroup: null };
    }
    const birthDate = new Date(birthDateStr);
    const today = new Date();
    let age = today.getFullYear() - birthDate.getFullYear();
    const monthDiff = today.getMonth() - birthDate.getMonth();
    if (monthDiff < 0 || (monthDiff === 0 && today.getDate() < birthDate.getDate())) {
        age--;
    }
    let ageGroup = 'Adult';
    if (age < 13) ageGroup = 'Child';
    else if (age < 18) ageGroup = 'Teen';
    else if (age >= 60) ageGroup = 'Senior';
    return { age: age, ageGroup: ageGroup };
}

function updateFooterDate() {
    const today = new Date().toLocaleDateString('en-US', {
        year: 'numeric',
        month: 'long',
        day: 'numeric'
    });
    tableFooter.textContent = 'Date: ' + today;
}

function buildDetailsElement(member) {
    const fields = [
        { label: 'Birth Date', value: member.birth_date },
        { label: 'Age Group', value: member.age_group },
        { label: 'Disability Category', value: member.disability_category },
        { label: 'Contact Number', value: member.contact_number },
        { label: 'Education Level', value: member.education_level },
        { label: 'School Name', value: member.school_name },
        { label: 'Course / Field of Study', value: member.course },
        { label: 'Education Status', value: member.education_status },
        { label: 'Year Graduated / Last Attended', value: member.education_year },
        { label: 'Work Ability', value: member.work_status },
        { label: 'Address', value: member.address, full: true },
        { label: 'Skills / Training / Certificates', value: member.skills, full: true },
        { label: 'Reason Unable to Work', value: member.work_reason, full: true }
    ];

    const grid = document.createElement('div');
    grid.className = 'details-grid';

    fields.forEach(item => {
        const box = document.createElement('div');
        box.className = item.full ? 'detail-box full-span' : 'detail-box';

        const label = document.createElement('span');
        label.className = 'detail-label';
        label.textContent = item.label;

        const val = document.createElement('span');
        val.className = 'detail-value';
        val.textContent = displayValue(item.value);

        box.appendChild(label);
        box.appendChild(val);
        grid.appendChild(box);
    });

    return grid;
}
  '</div>';


function openEditModal(member) {
    document.getElementById('editMemberId').value = member.id;
    document.getElementById('editLastName').value = member.last_name || '';
    document.getElementById('editFirstName').value = member.first_name || '';
    document.getElementById('editMiddleName').value = member.middle_name || '';
    document.getElementById('editSuffix').value = member.suffix || '';
    document.getElementById('editPwdId').value = member.pwd_id_number || '';
    document.getElementById('editBirthDate').value = member.birth_date || '';
    document.getElementById('editGender').value = member.gender || 'Male';
    document.getElementById('editDisabilityType').value = member.disability_type || 'Physical Disability';
    document.getElementById('editContactNumber').value = member.contact_number || '';
    document.getElementById('editEducationLevel').value = member.education_level || '';
    document.getElementById('editEducationStatus').value = member.education_status || '';
    document.getElementById('editWorkStatus').value = member.work_status || '';
    document.getElementById('editAddress').value = member.address || '';
    editModal.hidden = false;
}

function closeEditModal() {
    editModal.hidden = true;
}

async function deleteMember(member) {
    const confirmed = confirm('Are you sure you want to delete ' + member.fullName + '? This cannot be undone.');
    if (!confirmed) return;

    const { error } = await db
        .from('pwd_members')
        .delete()
        .eq('id', member.id);

    if (error) {
        alert('Error deleting member: ' + error.message);
        return;
    }

    if (expandedMemberId === member.id) {
        expandedMemberId = null;
    }
    await fetchMembers();
}

editForm.addEventListener('submit', async (e) => {
    e.preventDefault();

    const memberId = Number(document.getElementById('editMemberId').value);
    const birthDateVal = document.getElementById('editBirthDate').value;
    const { age, ageGroup } = calculateAgeInfo(birthDateVal);

    const updatedMember = {
        last_name: document.getElementById('editLastName').value.trim(),
        first_name: document.getElementById('editFirstName').value.trim(),
        middle_name: document.getElementById('editMiddleName').value.trim() || null,
        suffix: document.getElementById('editSuffix').value.trim() || null,
        pwd_id_number: document.getElementById('editPwdId').value.trim() || null,
        birth_date: birthDateVal || null,
        age: age,
        age_group: ageGroup,
        gender: document.getElementById('editGender').value,
        disability_type: document.getElementById('editDisabilityType').value,
        contact_number: document.getElementById('editContactNumber').value.trim() || null,
        address: document.getElementById('editAddress').value.trim() || null
    };

    const { error: memberError } = await db
        .from('pwd_members')
        .update(updatedMember)
        .eq('id', memberId);

    if (memberError) {
        alert('Error updating member: ' + memberError.message);
        return;
    }

    const eduLevel = document.getElementById('editEducationLevel').value;
    const eduStatus = document.getElementById('editEducationStatus').value;
    const workStatus = document.getElementById('editWorkStatus').value;

    if (eduLevel || eduStatus || workStatus) {
        const { data: existingEdu } = await db
            .from('educational_backgrounds')
            .select('id')
            .eq('member_id', memberId)
            .maybeSingle();

        const eduPayload = {
            member_id: memberId,
            education_level: eduLevel || 'No formal education',
            education_status: eduStatus || 'Completed',
            work_status: workStatus || 'Able to work'
        };

        if (existingEdu && existingEdu.id) {
            await db
                .from('educational_backgrounds')
                .update(eduPayload)
                .eq('id', existingEdu.id);
        } else {
            await db
                .from('educational_backgrounds')
                .insert([eduPayload]);
        }
    }

    closeEditModal();
    await fetchMembers();
});

async function fetchMembers() {
    memberCount.textContent = 'Loading members from database...';

    const [membersRes, educationRes] = await Promise.all([
        db.from('pwd_members').select('*').order('id', { ascending: true }),
        db.from('educational_backgrounds').select('*')
    ]);

    if (membersRes.error) {
        memberTableBody.innerHTML = '';
        memberCount.textContent = 'Database Error: ' + membersRes.error.message;
        return;
    }

    const educationByMember = new Map();
    (educationRes.data || []).forEach(edu => {
        if (edu.member_id !== null && edu.member_id !== undefined) {
            educationByMember.set(Number(edu.member_id), edu);
        }
    });

    allMembers = (membersRes.data || []).map(member => {
        const edu = educationByMember.get(Number(member.id)) || {};
        const merged = {
            ...member,
            education_level: member.education_level || edu.education_level || null,
            school_name: member.school_name || edu.school_name || null,
            course: member.course || edu.course || null,
            education_status: member.education_status || edu.education_status || null,
            education_year: member.education_year || edu.education_year || null,
            skills: member.skills || edu.skills || null,
            work_status: member.work_status || edu.work_status || null,
            work_reason: member.work_reason || edu.work_reason || null
        };
        return {
            ...merged,
            fullName: formatFullName(merged)
        };
    });

    renderMembers();
}

function renderMembers() {
    const query = searchInput.value.trim().toLocaleLowerCase();
    const matches = allMembers.filter(member => {
        const searchableValues = [
            member.pwd_id_number,
            member.fullName,
            member.last_name,
            member.first_name,
            member.middle_name,
            member.suffix,
            member.birth_date,
            member.age,
            member.age_group,
            member.gender,
            member.disability_type,
            member.disability_category,
            member.address,
            member.contact_number,
            member.education_level,
member.school_name,
member.course,
member.education_status,
member.education_year,
member.skills,
member.work_status,
member.work_reason
];
return searchableValues.some(value =>
displayValue(value).toLocaleLowerCase().includes(query)
);
});
memberTableBody.innerHTML = '';
memberCount.textContent = allMembers.length
? 'Showing ' + matches.length + ' of ' + allMembers.length + ' registered member' + (allMembers.length === 1 ? '' : 's')
: 'No members registered yet.';
    matches.forEach(member => {
        const isExpanded = expandedMemberId === member.id;
        const row = document.createElement('tr');
        row.className = 'member-summary-row';

        const tdId = document.createElement('td');
        tdId.textContent = displayValue(member.pwd_id_number);

        const tdName = document.createElement('td');
        const nameBtn = document.createElement('button');
        nameBtn.type = 'button';
        nameBtn.className = 'member-name-btn';
        nameBtn.setAttribute('aria-expanded', String(isExpanded));
        nameBtn.textContent = member.fullName;
        tdName.appendChild(nameBtn);

        const tdAge = document.createElement('td');
        tdAge.textContent = displayValue(member.age);

        const tdGender = document.createElement('td');
        tdGender.textContent = displayValue(member.gender);

        const tdDisability = document.createElement('td');
        tdDisability.textContent = displayValue(member.disability_type);

        const tdActions = document.createElement('td');
        const actionWrap = document.createElement('div');
        actionWrap.className = 'action-cell';

        const editBtn = document.createElement('button');
        editBtn.type = 'button';
        editBtn.className = 'btn-edit';
        editBtn.textContent = 'Edit';
        editBtn.addEventListener('click', (e) => {
            e.stopPropagation();
            openEditModal(member);
        });

        const deleteBtn = document.createElement('button');
        deleteBtn.type = 'button';
        deleteBtn.className = 'btn-delete';
        deleteBtn.textContent = 'Delete';
        deleteBtn.addEventListener('click', (e) => {
            e.stopPropagation();
            deleteMember(member);
        });

        actionWrap.appendChild(editBtn);
        actionWrap.appendChild(deleteBtn);
        tdActions.appendChild(actionWrap);

        row.appendChild(tdId);
        row.appendChild(tdName);
        row.appendChild(tdAge);
        row.appendChild(tdGender);
        row.appendChild(tdDisability);
        row.appendChild(tdActions);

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
if (allMembers.length && matches.length === 0) {
memberCount.textContent = 'No members match your search.';
}

closeEditModalBtn.addEventListener('click', closeEditModal);
cancelEditBtn.addEventListener('click', closeEditModal);
editModal.addEventListener('click', (e) => {
if (e.target === editModal) closeEditModal();
});
searchInput.addEventListener('input', renderMembers);
updateFooterDate();
fetchMembers();
