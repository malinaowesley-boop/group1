const adminShell = document.querySelector('.admin-page');
const adminLogout = document.getElementById('adminLogout');
const adminName = document.getElementById('adminName');
const adminInitials = document.getElementById('adminInitials');

if (adminShell && adminName && adminInitials) {
    let adminUser = null;
    const storedAdmin = localStorage.getItem('loggedInUser');

    if (storedAdmin) {
        try {
            adminUser = JSON.parse(storedAdmin);
        } catch (error) {
            console.error('Unable to read the saved admin profile.', error);
        }
    }

    const name = String(adminUser?.full_name || adminUser?.email || 'Administrator').trim();
    const initials = name.split(/\s+/).filter(Boolean).slice(0, 2).map(part => part[0]).join('').toUpperCase() || 'AD';

    adminName.textContent = name;
    adminInitials.textContent = initials;
}

if (adminShell && adminLogout) {
    adminLogout.addEventListener('click', () => {
        localStorage.removeItem('loggedInUser');
        window.location.href = adminShell.dataset.homeUrl || '../sample2/sample2.html';
    });
}
