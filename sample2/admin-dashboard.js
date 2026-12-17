const adminDashboard = document.getElementById('adminDashboard');
const storedAdmin = localStorage.getItem('loggedInUser');
let adminUser = null;
let dashboardMembers = [];

if (storedAdmin) {
    try {
        adminUser = JSON.parse(storedAdmin);
    } catch (error) {
        console.error('Unable to read the saved admin profile.', error);
    }
}

if (adminUser && typeof adminUser === 'object') {
    document.body.classList.add('admin-mode');
    adminDashboard.hidden = false;
    initializeAdminDashboard();
} else {
    window.location.replace('../sample1/index.html');
}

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

function getMemberName(member) {
    const nameParts = [
        member.first_name,
        member.middle_name && member.middle_name.toUpperCase() !== 'N/A' ? member.middle_name : '',
        member.last_name,
        member.suffix && member.suffix.toUpperCase() !== 'N/A' ? member.suffix : ''
    ].filter(Boolean);

    return nameParts.join(' ') || 'Unnamed member';
}

function setAdminProfile() {
    const fullName = String(adminUser.full_name || adminUser.email || 'Administrator').trim();
    const nameParts = fullName.split(/\s+/).filter(Boolean);
    const initials = nameParts.slice(0, 2).map(part => part[0]).join('').toUpperCase() || 'AD';

    document.getElementById('adminName').textContent = fullName;
    document.getElementById('welcomeName').textContent = nameParts[0] || 'Administrator';
    document.getElementById('adminInitials').textContent = initials;
    document.getElementById('adminDate').textContent = new Date().toLocaleDateString('en-US', {
        weekday: 'long',
        month: 'long',
        day: 'numeric',
        year: 'numeric'
    });
}

function renderStatistics(members) {
    const total = members.length;
    const educationRecorded = members.filter(member =>
        member.education_level && String(member.education_level).trim()
    ).length;
    const adults = members.filter(member => getAgeGroup(member) === 'adult').length;
    const minors = members.filter(member => getAgeGroup(member) === 'minor').length;
    const ageRecorded = adults + minors;
    const ableToWork = members.filter(member =>
        String(member.work_status || '').trim().toLowerCase() === 'able to work'
    ).length;
    const unableToWork = members.filter(member =>
        String(member.work_status || '').trim().toLowerCase() === 'unable to work'
    ).length;
    const workStatusRecorded = ableToWork + unableToWork;
    const studying = members.filter(member =>
        String(member.education_status || '').trim().toLowerCase() === 'currently studying'
    ).length;
    const completionPercent = total ? Math.round((educationRecorded / total) * 100) : 0;
    const adultPercent = ageRecorded ? Math.round((adults / ageRecorded) * 100) : 0;
    const minorPercent = ageRecorded ? Math.round((minors / ageRecorded) * 100) : 0;
    const ablePercent = workStatusRecorded ? Math.round((ableToWork / workStatusRecorded) * 100) : 0;
    const unablePercent = workStatusRecorded ? Math.round((unableToWork / workStatusRecorded) * 100) : 0;

    document.getElementById('statTotal').textContent = total.toLocaleString();
    document.getElementById('statEducation').textContent = educationRecorded.toLocaleString();
    document.getElementById('statEducationNote').textContent = `${completionPercent}% of member profiles`;
    document.getElementById('statWorkReady').textContent = ableToWork.toLocaleString();
    document.getElementById('statWorkNote').textContent = total ? `${Math.round((ableToWork / total) * 100)}% of members` : 'No member records yet';
    document.getElementById('statStudying').textContent = studying.toLocaleString();
    document.getElementById('adultCount').textContent = adults.toLocaleString();
    document.getElementById('minorCount').textContent = minors.toLocaleString();
    document.getElementById('adultShare').textContent = `${adultPercent}% of recorded ages`;
    document.getElementById('minorShare').textContent = `${minorPercent}% of recorded ages`;
    document.getElementById('ageOverviewNote').textContent = `${ageRecorded} member${ageRecorded === 1 ? '' : 's'} with age recorded`;
    document.getElementById('adultSegment').style.width = `${adultPercent}%`;
    document.getElementById('minorSegment').style.width = `${minorPercent}%`;
    document.getElementById('ableWorkCount').textContent = ableToWork.toLocaleString();
    document.getElementById('unableWorkCount').textContent = unableToWork.toLocaleString();
    document.getElementById('ableWorkShare').textContent = `${ablePercent}% of recorded statuses`;
    document.getElementById('unableWorkShare').textContent = `${unablePercent}% of recorded statuses`;
    document.getElementById('workOverviewNote').textContent =
        `${workStatusRecorded} member${workStatusRecorded === 1 ? '' : 's'} with work status recorded`;
    document.getElementById('ableWorkSegment').style.width = `${ablePercent}%`;
    document.getElementById('unableWorkSegment').style.width = `${unablePercent}%`;
    document.getElementById('readinessPercent').textContent = `${completionPercent}%`;
    document.getElementById('readinessLabel').textContent = `${educationRecorded} ${educationRecorded === 1 ? 'profile' : 'profiles'} recorded`;
    document.getElementById('readinessCount').textContent = educationRecorded.toLocaleString();
    document.getElementById('readinessMissing').textContent = (total - educationRecorded).toLocaleString();
    document.getElementById('readinessRing').style.background =
        `conic-gradient(#6975eb 0 ${completionPercent}%, #eff0f6 ${completionPercent}% 100%)`;
}

function getAgeGroup(member) {
    if (member.age !== null && member.age !== undefined && String(member.age).trim() !== '') {
        const age = Number(member.age);
        if (Number.isFinite(age) && age >= 0) {
            return age < 18 ? 'minor' : 'adult';
        }
    }

    const ageGroup = String(member.age_group || '').trim().toLowerCase();
    if (ageGroup === 'child' || ageGroup === 'teen' || ageGroup === 'minor') {
        return 'minor';
    }
    if (ageGroup === 'adult' || ageGroup === 'senior') {
        return 'adult';
    }
    return null;
}

function renderAttainment(members) {
    const educationLevels = [
        'Elementary',
        'Junior High School',
        'Senior High School',
        'Vocational / Technical',
        'Some College',
        'College Graduate',
        'Postgraduate',
        'No formal education'
    ];
    const counts = educationLevels.map(level =>
        members.filter(member =>
            String(member.education_level || '').toLowerCase() === level.toLowerCase()
        ).length
    );
    const maximum = Math.max(...counts, 1);

    document.getElementById('attainmentChart').innerHTML = educationLevels.map((level, index) => {
        const width = counts[index] ? Math.max((counts[index] / maximum) * 100, 4) : 0;
        return `
            <div class="attainment-row">
                <span class="attainment-label">${escapeHtml(level)}</span>
                <span class="attainment-track"><span class="attainment-fill" style="width:${width}%"></span></span>
                <span class="attainment-count">${counts[index]}</span>
            </div>
        `;
    }).join('');
}

function renderMemberRows() {
    const query = document.getElementById('adminSearch').value.trim().toLocaleLowerCase();
    const filteredMembers = dashboardMembers.filter(member => {
        const values = [
            getMemberName(member),
            member.pwd_id_number,
            member.disability_type,
            member.education_level,
            member.education_status,
            member.work_status
        ];

        return values.some(value => displayValue(value).toLocaleLowerCase().includes(query));
    });

    const resultLabel = query
        ? `Showing ${Math.min(filteredMembers.length, 8)} of ${filteredMembers.length} matching member${filteredMembers.length === 1 ? '' : 's'}`
        : `Latest ${Math.min(filteredMembers.length, 8)} of ${filteredMembers.length} member${filteredMembers.length === 1 ? '' : 's'}`;

    document.getElementById('adminRecordCount').textContent = resultLabel;
    const rows = document.getElementById('adminMemberRows');

    if (!filteredMembers.length) {
        rows.innerHTML = `<tr><td class="admin-empty" colspan="5">${query ? 'No members match your search.' : 'No members registered yet.'}</td></tr>`;
        return;
    }

    rows.innerHTML = filteredMembers.slice(0, 8).map(member => {
        const fullName = getMemberName(member);
        const initials = [member.first_name, member.last_name]
            .map(part => String(part || '').trim().charAt(0))
            .join('')
            .toUpperCase() || 'NA';
        const educationStatus = displayValue(member.education_status);
        const workStatus = displayValue(member.work_status);
        const educationClass = educationStatus.toLowerCase() === 'completed' ? 'completed' :
            educationStatus.toLowerCase() === 'did not complete' ? 'incomplete' : '';
        const workClass = workStatus.toLowerCase() === 'able to work' ? 'able' :
            workStatus.toLowerCase() === 'unable to work' ? 'unable' : 'unrecorded';

        return `
            <tr>
                <td>
                    <span class="admin-member">
                        <span class="admin-member-avatar" aria-hidden="true">${escapeHtml(initials)}</span>
                        <span class="admin-member-copy">
                            <span class="admin-member-name">${escapeHtml(fullName)}</span>
                            <span class="admin-member-secondary">${escapeHtml(displayValue(member.gender))}${member.age !== null && member.age !== undefined ? ` · ${escapeHtml(member.age)} yrs` : ''}</span>
                        </span>
                    </span>
                </td>
                <td><span class="admin-record-id">${escapeHtml(displayValue(member.pwd_id_number))}</span></td>
                <td><span class="admin-badge disability">${escapeHtml(displayValue(member.disability_type))}</span></td>
                <td>
                    <span class="admin-education">
                        <span>${escapeHtml(displayValue(member.education_level))}</span>
                        <small class="admin-badge ${educationClass}">${escapeHtml(educationStatus)}</small>
                    </span>
                </td>
                <td><span class="admin-badge work ${workClass}">${escapeHtml(workStatus)}</span></td>
            </tr>
        `;
    }).join('');
}
async function loadAdminMembers() {
const status = document.getElementById('adminStatus');
status.textContent = 'Loading member data…';
status.classList.remove('error');
try {
const [membersRes, educationRes] = await Promise.all([
db.from('pwd_members').select('*').order('id', { ascending: false }),
db.from('educational_backgrounds').select('*')
]);
if (membersRes.error) {
throw membersRes.error;
}
if (educationRes.error) {
throw educationRes.error;
}
const educationByMember = new Map();
(educationRes.data || []).forEach(edu => {
if (edu.member_id !== null && edu.member_id !== undefined) {
educationByMember.set(Number(edu.member_id), edu);
}
});
dashboardMembers = (membersRes.data || []).map(member => {
const edu = educationByMember.get(Number(member.id)) || {};
return {
...member,
education_level: member.education_level || edu.education_level || null,
education_status: member.education_status || edu.education_status || null,
work_status: member.work_status || edu.work_status || null,
school_name: member.school_name || edu.school_name || null,
course: member.course || edu.course || null,
education_year: member.education_year || edu.education_year || null,
skills: member.skills || edu.skills || null,
work_reason: member.work_reason || edu.work_reason || null
};
});
renderStatistics(dashboardMembers);
renderAttainment(dashboardMembers);
renderMemberRows();
status.textContent = '';
} catch (error) {
dashboardMembers = [];
renderStatistics(dashboardMembers);
renderAttainment(dashboardMembers);
renderMemberRows();
status.textContent = 'Unable to load member data: ' + (error.message || 'Please try again.');

status.classList.add('error');
}
}
function initializeAdminDashboard() {
<<<<<<< HEAD
setAdminProfile();
document.getElementById('adminSearch').addEventListener('input', renderMemberRows);
document.getElementById('adminLogout').addEventListener('click', () => {
localStorage.removeItem('loggedInUser');
window.location.replace('../sample1/index.html');
});
loadAdminMembers();
}
=======
    setAdminProfile();
    document.getElementById('adminSearch').addEventListener('input', renderMemberRows);
    document.getElementById('adminLogout').addEventListener('click', () => {
        localStorage.removeItem('loggedInUser');
        window.location.href = '/dashboard';
    });
    loadAdminMembers();
}
>>>>>>> 994ac2558e918cffccf5cd286f7747e3094ecf1a
