const educationForm = document.getElementById('educationForm');
const formMessage = document.getElementById('formMessage');
const formOutput = document.getElementById('formOutput');
const outputDetails = document.getElementById('outputDetails');
const submitButton = document.getElementById('submitButton');
const workReasonInput = document.getElementById('workReason');
const workReasonRequired = document.getElementById('workReasonRequired');
const workReasonHint = document.getElementById('workReasonHint');
const requestedMemberId = new URLSearchParams(window.location.search).get('memberId');
const memberId = requestedMemberId || sessionStorage.getItem('pendingEducationMemberId');

function showFormMessage(message) {
    formMessage.textContent = message;
    formMessage.hidden = !message;
}

function getEducationErrorMessage(action, error) {
    const detail = String(error?.message || '');
    const missingColumn = /column\s+[\w."]+\s+does not exist/i.test(detail) ||
        /could not find the .* column .* in the schema cache/i.test(detail);

    if (missingColumn) {
        return 'The education fields are missing from the database. Run supabase-education-columns.sql in the Supabase SQL Editor, then reload this page.';
    }

    return `Unable to ${action}: ${detail || 'Please try again.'}`;
}

function escapeHtml(value) {
    return String(value ?? '')
        .replace(/&/g, '&amp;')
        .replace(/</g, '&lt;')
        .replace(/>/g, '&gt;')
        .replace(/"/g, '&quot;')
        .replace(/'/g, '&#39;');
}

function setFormDisabled(disabled) {
    educationForm.querySelectorAll('input, select, textarea, button').forEach(control => {
        control.disabled = disabled;
    });
}

function toggleWorkReason() {
    const unableToWork = educationForm.querySelector('input[name="workStatus"]:checked')?.value === 'Unable to work';
    workReasonInput.required = unableToWork;
    workReasonInput.disabled = !unableToWork;
    workReasonRequired.hidden = !unableToWork;
    workReasonHint.textContent = unableToWork
        ? 'Required: explain why the member is unable to work.'
        : 'Select “Unable to work” to enter a reason.';
}

function populateForm(member) {
    document.getElementById('educationLevel').value = member.education_level || '';
    document.getElementById('schoolName').value = member.school_name || '';
    document.getElementById('course').value = member.course || '';
    document.getElementById('educationStatus').value = member.education_status || '';
    document.getElementById('educationYear').value = member.education_year || '';
    document.getElementById('skills').value = member.skills || '';
    workReasonInput.value = member.work_reason || '';

    const statusInput = Array.from(educationForm.querySelectorAll('input[name="workStatus"]'))
        .find(input => input.value === member.work_status);
    if (statusInput) statusInput.checked = true;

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
        ['Reason the member is unable to work', member.work_reason]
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
        showFormMessage('Select a member from the Members page or start by registering a new member.');
        setFormDisabled(true);
        return;
    }

    setFormDisabled(true);
    showFormMessage('');

    try {
        const { data: member, error } = await db
            .from('pwd_members')
            .select('education_level, school_name, course, education_status, education_year, skills, work_status, work_reason')
            .eq('id', memberId)
            .single();

        if (error) throw error;

        populateForm(member);
        setFormDisabled(false);
        toggleWorkReason();
    } catch (error) {
        showFormMessage(getEducationErrorMessage("load the member's education details", error));
        setFormDisabled(true);
    }
}

educationForm.querySelectorAll('input[name="workStatus"]').forEach(input => {
    input.addEventListener('change', toggleWorkReason);
});

document.getElementById('editButton').addEventListener('click', () => {
    formOutput.hidden = true;
    educationForm.hidden = false;
    showFormMessage('');
});

educationForm.addEventListener('submit', async event => {
    event.preventDefault();
    showFormMessage('');

    if (!memberId) {
        showFormMessage('Select a member from the Members page or start by registering a new member.');
        return;
    }

    if (!educationForm.reportValidity()) return;

    const educationYear = document.getElementById('educationYear').value;
    const workStatus = educationForm.querySelector('input[name="workStatus"]:checked').value;
    const education = {
        education_level: document.getElementById('educationLevel').value,
        school_name: document.getElementById('schoolName').value.trim() || null,
        course: document.getElementById('course').value.trim() || null,
        education_status: document.getElementById('educationStatus').value,
        education_year: educationYear ? Number(educationYear) : null,
        skills: document.getElementById('skills').value.trim() || null,
        work_status: workStatus,
        work_reason: workStatus === 'Unable to work' ? workReasonInput.value.trim() || null : null
    };

    submitButton.disabled = true;
    submitButton.textContent = 'Saving...';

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
        showFormMessage(getEducationErrorMessage('save education details', error));
    } finally {
        submitButton.disabled = false;
        submitButton.textContent = 'Save education details';
    }
});

loadMemberEducation();
