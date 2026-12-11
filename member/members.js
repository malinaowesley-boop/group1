const searchInput = document.getElementById('memberSearch');
const memberTableBody = document.getElementById('memberTableBody');
const memberCount = document.getElementById('memberCount');
const tableFooter = document.getElementById('tableFooter');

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

function buildDetailsHtml(member) {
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
        { label: 'Reason the Member Is Unable to Work', value: member.work_reason, full: true }
    ];

    return `
        <div class="details-grid">
            ${fields.map(item => `
                <div class="${item.full ? 'detail-box full-span' : 'detail-box'}">
                    <span class="detail-label">${escapeHtml(item.label)}</span>
                    <span class="detail-value">${escapeHtml(displayValue(item.value))}</span>
                </div>
            `).join('')}
            <a class="education-detail-link full-span" href="../sample3/education.html?memberId=${encodeURIComponent(String(member.id))}">
                Edit educational background →
            </a>
        </div>
    `;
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
        const isExpanded = expandedMemberId === member.id;
        const row = document.createElement('tr');
        row.className = 'member-summary-row';
        row.innerHTML = `
            <td>${escapeHtml(displayValue(member.pwd_id_number))}</td>
            <td>
                <button type="button" class="member-name-btn" aria-expanded="${isExpanded}">
                    ${escapeHtml(member.fullName)}
                </button>
            </td>
            <td>${escapeHtml(displayValue(member.age))}</td>
            <td>${escapeHtml(displayValue(member.gender))}</td>
            <td>${escapeHtml(displayValue(member.disability_type))}</td>
            <td class="member-actions-cell">
                <button type="button" class="member-delete-btn" aria-label="Delete ${escapeHtml(member.fullName)}" title="Delete member">
                    <svg viewBox="0 0 24 24" aria-hidden="true" focusable="false">
                        <path d="M9 3h6l1 2h4v2H4V5h4l1-2zm-3 6h12l-1 12H7L6 9zm3 2v8h2v-8H9zm4 0v8h2v-8h-2z"/>
                    </svg>
                </button>
            </td>
        `;

        row.addEventListener('click', () => {
            expandedMemberId = expandedMemberId === member.id ? null : member.id;
            renderMembers();
        });
        row.querySelector('.member-delete-btn').addEventListener('click', event => {
            event.stopPropagation();
            deleteMember(member, event.currentTarget);
        });

        memberTableBody.appendChild(row);

        if (isExpanded) {
            const detailsRow = document.createElement('tr');
            detailsRow.className = 'member-details-row';
            detailsRow.innerHTML = `<td colspan="6">${buildDetailsHtml(member)}</td>`;
            memberTableBody.appendChild(detailsRow);
        }
    });

    if (allMembers.length && matches.length === 0) {
        memberCount.textContent = 'No members match your search.';
    }
}

async function deleteMember(member, button) {
    const confirmed = window.confirm(
        `Delete ${member.fullName} from the member records? This action cannot be undone.`
    );
    if (!confirmed) return;

    const actionStatus = document.getElementById('memberActionStatus');
    actionStatus.classList.remove('error');
    actionStatus.textContent = `Deleting ${member.fullName}...`;
    button.disabled = true;

    try {
        const { error } = await db
            .from('pwd_members')
            .delete()
            .eq('id', member.id)
            .select('id')
            .single();

        if (error) throw error;

        allMembers = allMembers.filter(item => item.id !== member.id);
        if (expandedMemberId === member.id) expandedMemberId = null;
        renderMembers();
        actionStatus.textContent = `${member.fullName} was deleted.`;
    } catch (error) {
        actionStatus.textContent = `Unable to delete ${member.fullName}: ${error.message || 'Please try again.'}`;
        actionStatus.classList.add('error');
        button.disabled = false;
    }
}

searchInput.addEventListener('input', renderMembers);
updateFooterDate();
fetchMembers();
