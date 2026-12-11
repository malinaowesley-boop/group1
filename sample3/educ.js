const educationForm = document.getElementById('educationForm');
const workRadios = document.querySelectorAll('input[name="workStatus"]');
const reasonField = document.getElementById('reasonField');
const workReason = document.getElementById('workReason');
const workReasonRequired = document.getElementById('workReasonRequired');
const formMessage = document.getElementById('formMessage');

workRadios.forEach((radio) => {
    radio.addEventListener('change', () => {
        const unableToWork = radio.value === 'Unable to work' && radio.checked;
        reasonField.hidden = !unableToWork;
        workReason.required = unableToWork;
        workReasonRequired.hidden = !unableToWork;
        if (!unableToWork) {
            workReason.value = '';
        }
    });
});

educationForm.addEventListener('submit', async (event) => {
    event.preventDefault();

    const memberId = sessionStorage.getItem('pendingEducationMemberId');
    const selectedWorkStatus = document.querySelector('input[name="workStatus"]:checked');

    if (!memberId) {
        formMessage.textContent = 'Member information is missing. Please register the member again.';
        formMessage.hidden = false;
        return;
    }

    if (!selectedWorkStatus) {
        formMessage.textContent = 'Please select a work ability.';
        formMessage.hidden = false;
        return;
    }

    const workStatus = selectedWorkStatus.value;
    const educationData = {
        education_level: document.getElementById('educationLevel').value,
        school_name: document.getElementById('schoolName').value.trim() || null,
        course: document.getElementById('course').value.trim() || null,
        education_status: document.getElementById('educationStatus').value,
        education_year: document.getElementById('educationYear').value
            ? Number(document.getElementById('educationYear').value)
            : null,
        skills: document.getElementById('skills').value.trim() || null,
        work_status: workStatus,
        work_reason: workStatus === 'Unable to work'
            ? workReason.value.trim()
            : null
    };

    const { error: memberError } = await db
        .from('pwd_members')
        .update(educationData)
        .eq('id', Number(memberId));

    if (memberError) {
        formMessage.textContent = 'Database Error: ' + memberError.message;
        formMessage.hidden = false;
        return;
    }

    sessionStorage.removeItem('pendingEducationMemberId');
    window.location.href = '../member/members.html';
});
