const educationForm = document.getElementById('educationForm');
const workRadios = document.querySelectorAll('input[name="workStatus"]');
const reasonField = document.getElementById('reasonField');
const workReason = document.getElementById('workReason');
<<<<<<< HEAD
=======
const formMessage = document.getElementById('formMessage');
>>>>>>> 8bef7d3a0ab245ee6407430154c4979337f9d66e

workRadios.forEach((radio) => {
    radio.addEventListener('change', () => {
        if (radio.value === 'Unable to work' && radio.checked) {
            reasonField.hidden = false;
            workReason.required = true;
        } else {
            reasonField.hidden = true;
            workReason.required = false;
            workReason.value = '';
        }
    });
});

<<<<<<< HEAD
educationForm.addEventListener('submit', (e) => {
    e.preventDefault();
=======
educationForm.addEventListener('submit', async (e) => {
    e.preventDefault();

    const memberId = sessionStorage.getItem('pendingEducationMemberId');
    const workStatus = document.querySelector('input[name="workStatus"]:checked').value;

    const educationData = {
        member_id: memberId ? Number(memberId) : null,
        education_level: document.getElementById('educationLevel').value,
        school_name: document.getElementById('schoolName').value || null,
        course: document.getElementById('course').value || null,
        education_status: document.getElementById('educationStatus').value,
        education_year: document.getElementById('educationYear').value ? Number(document.getElementById('educationYear').value) : null,
        skills: document.getElementById('skills').value || null,
        work_status: workStatus,
        work_reason: workStatus === 'Unable to work' ? document.getElementById('workReason').value : null
    };

    const { error } = await db
        .from('educational_backgrounds')
        .insert([educationData]);

    if (error) {
        formMessage.textContent = 'Database Error: ' + error.message;
        formMessage.hidden = false;
        return;
    }

    sessionStorage.removeItem('pendingEducationMemberId');
>>>>>>> 8bef7d3a0ab245ee6407430154c4979337f9d66e
    window.location.href = '../member/members.html';
});
