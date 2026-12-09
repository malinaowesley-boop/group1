const searchInput = document.getElementById('memberSearch');
const memberTableBody = document.getElementById('memberTableBody');
const memberCount = document.getElementById('memberCount');
const tableFooter = document.getElementById('tableFooter');

let allMembers = [];

function escapeHtml(value) {
    return String(value ?? '')
        .replace(/&/g, '&amp;')
        .replace(/</g, '&lt;')
        .replace(/>/g, '&gt;')
        .replace(/"/g, '&quot;')
        .replace(/'/g, "'");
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
    return `${member.last_name}, ${afterLastName}`;
}

function updateFooterDate() {
    const today = new Date().toLocaleDateString('en-US', {
        year: 'numeric',
        month: 'long',
        day: 'numeric'
    });
    tableFooter.textContent = `Date: ${today}`;
}

async function fetchMembers() {
    memberCount.textContent = 'Loading members from database...';

    const { data, error } = await db
        .from('pwd_members')
        .select('*')
        .order('id', { ascending: true });

    if (error) {
        memberTableBody.innerHTML = '';
        memberCount.textContent = 'Database Error: ' + error.message;
        return;
    }

    allMembers = data.map(member => ({
        ...member,
        fullName: formatFullName(member)
    }));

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
        ? `Showing ${matches.length} of ${allMembers.length} registered member${allMembers.length === 1 ? '' : 's'}`
        : 'No members registered yet.';

    matches.forEach(member => {
        const row = document.createElement('tr');
        row.innerHTML = `
            <td>${escapeHtml(displayValue(member.pwd_id_number))}</td>
            <td><strong>${escapeHtml(member.fullName)}</strong></td>
            <td>${escapeHtml(displayValue(member.birth_date))}</td>
            <td>${escapeHtml(displayValue(member.age))}</td>
            <td>${escapeHtml(displayValue(member.age_group))}</td>
            <td>${escapeHtml(displayValue(member.gender))}</td>
            <td>${escapeHtml(displayValue(member.disability_type))}</td>
            <td>${escapeHtml(displayValue(member.disability_category))}</td>
            <td>${escapeHtml(displayValue(member.address))}</td>
            <td>${escapeHtml(displayValue(member.contact_number))}</td>
            <td>${escapeHtml(displayValue(member.education_level))}</td>
            <td>${escapeHtml(displayValue(member.school_name))}</td>
            <td>${escapeHtml(displayValue(member.course))}</td>
            <td>${escapeHtml(displayValue(member.education_status))}</td>
            <td>${escapeHtml(displayValue(member.education_year))}</td>
            <td>${escapeHtml(displayValue(member.skills))}</td>
            <td>${escapeHtml(displayValue(member.work_status))}</td>
            <td>${escapeHtml(displayValue(member.work_reason))}</td>
        `;
        memberTableBody.appendChild(row);
    });

    if (allMembers.length && matches.length === 0) {
        memberCount.textContent = 'No members match your search.';
    }
}

searchInput.addEventListener('input', renderMembers);
updateFooterDate();
fetchMembers();
