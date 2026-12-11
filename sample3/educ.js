const educationForm = document.getElementById('educationForm');
const formMessage = document.getElementById('formMessage');
const formOutput = document.getElementById('formOutput');
const outputDetails = document.getElementById('outputDetails');
const submitButton = document.getElementById('submitButton');
const reasonField = document.getElementById('reasonField');
const workReasonInput = document.getElementById('workReason');
const memberId = sessionStorage.getItem('pendingEducationMemberId');

function showFormMessage(message) {
    formMessage.textContent = message;
    formMessage.hidden = !message;
}

function escapeHtml(value) {
    return String(value ?? '')
        .replace(/&/g, '&amp;')
        .replace(/</g, '&lt;')
        .replace(/>/g, '&gt;')
        .replace(/"/g, '&quot;')
        .replace(/'/g, '&#39;');
}

function toggleWorkReason() {
    const unableToWork = educationForm.querySelector('input[name="workStatus"]:checked')?.value === 'Unable to work';
    reasonField.hidden = !unableToWork;
    workReasonInput.required = unableToWork;
    if (!unableToWork) workReasonInput.value = '';
}

function populateForm(member) {
    document.getElementById('educationLevel').value = member.education_level || '';
    document.getElementById('schoolName').value = member.school_name || '';
    document.getElementById('course').value = member.course || '';
    document.getElementById('educationStatus').value = member.education_status || '';
    document.getElementById('educationYear').value = member.education_year || '';
    document.getElementById('skills').value = member.skills || '';
    document.getElementById('workReason').value = member.work_reason || '';

    const workStatus = member.work_status;
    if (workStatus) {
        const statusInput = Array.from(educationForm.querySelectorAll('input[name="workStatus"]'))
            .find(input => input.value === workStatus);
        if (statusInput) statusInput.checked = true;
    }

    toggleWorkReason();
}

function renderSavedDetails(member) {
    const details = [
        ['Highest educational attainment', member.education_level],
        ['School name', member.school_name],
        ['Course, strand, or field of study', member.course],
        ['Education status', member.education_status],
        ['Year graduated or last attended', member.education_year],
        ['Skills, training, or certificates', member.skills],
        ['Work ability', member.work_status],
        ['Reason unable to work', member.work_reason]
    ];

    outputDetails.innerHTML = details.map(([label, value]) => `
        <div>
            <dt>${escapeHtml(label)}</dt>
            <dd>${escapeHtml(value || 'N/A')}</dd>
        </div>
    `).join('');
}

async function loadMemberEducation() {
    if (!memberId) {
        showFormMessage('No member is selected. Start from member registration to add educational background.');
        educationForm.querySelectorAll('input, select, textarea, button').forEach(control => {
            control.disabled = true;
        });
        return;
    }

    try {
        const { data: member, error } = await db
            .from('pwd_members')
            .select('education_level, school_name, course, education_status, education_year, skills, work_status, work_reason')
            .eq('id', memberId)
            .single();

        if (error) throw error;
        populateForm(member);
    } catch (error) {
        showFormMessage(`Unable to load the member's education details: ${error.message || 'Please try again.'}`);
        educationForm.querySelectorAll('input, select, textarea, button').forEach(control => {
            control.disabled = true;
        });
    }
}

educationForm.querySelectorAll('input[name="workStatus"]').forEach(input => {
    input.addEventListener('change', toggleWorkReason);
});

document.getElementById('editButton').addEventListener('click', () => {
    formOutput.hidden = true;
    educationForm.hidden = false;
});

educationForm.addEventListener('submit', async event => {
    event.preventDefault();
    showFormMessage('');

    if (!educationForm.reportValidity()) return;

    if (!memberId) {
        showFormMessage('No member is selected. Start from member registration to add educational background.');
        return;
    }

    const educationYear = document.getElementById('educationYear').value;
    const education = {
        education_level: document.getElementById('educationLevel').value,
        school_name: document.getElementById('schoolName').value.trim() || null,
        course: document.getElementById('course').value.trim() || null,
        education_status: document.getElementById('educationStatus').value,
        education_year: educationYear ? Number(educationYear) : null,
        skills: document.getElementById('skills').value.trim() || null,
        work_status: educationForm.querySelector('input[name="workStatus"]:checked').value,
        work_reason: workReasonInput.value.trim() || null
    };

    submitButton.disabled = true;
    submitButton.textContent = 'Saving…';

    try {
        const { data: savedMember, error } = await db
            .from('pwd_members')
            .update(education)
            .eq('id', memberId)
            .select('education_level, school_name, course, education_status, education_year, skills, work_status, work_reason')
            .single();

        if (error) throw error;

        renderSavedDetails(savedMember);
        educationForm.hidden = true;
        formOutput.hidden = false;
    } catch (error) {
        showFormMessage(`Unable to save education details: ${error.message || 'Please try again.'}`);
    } finally {
        submitButton.disabled = false;
        submitButton.textContent = 'Save education details';
    }
});

toggleWorkReason();
loadMemberEducation();
