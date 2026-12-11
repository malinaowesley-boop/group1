const educationForm = document.getElementById('educationForm');
const workRadios = document.querySelectorAll('input[name="workStatus"]');
const reasonField = document.getElementById('reasonField');
const workReason = document.getElementById('workReason');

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

educationForm.addEventListener('submit', (e) => {
    e.preventDefault();
    window.location.href = '../member/members.html';
});
