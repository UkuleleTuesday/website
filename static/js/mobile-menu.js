/**
 * Mobile Menu Toggle Functionality
 * Simple JavaScript to handle hamburger menu click and mobile menu display
 */

// Wait for DOM to be ready
document.addEventListener('DOMContentLoaded', function() {
    const hamburger = document.querySelector('.mobile-menu-toggle');
    const mobileMenu = document.querySelector('.header_mobile');
    
    if (hamburger && mobileMenu) {
        hamburger.addEventListener('click', function() {
            // Toggle open class on hamburger for animation
            const opening = !hamburger.classList.contains('open');
            hamburger.classList.toggle('open', opening);
            hamburger.setAttribute('aria-expanded', String(opening));
            mobileMenu.style.display = opening ? 'block' : 'none';
        });
        
        // Close mobile menu when clicking on menu items (for better UX)
        const menuLinks = mobileMenu.querySelectorAll('a');
        menuLinks.forEach(function(link) {
            link.addEventListener('click', function() {
                hamburger.classList.remove('open');
                hamburger.setAttribute('aria-expanded', 'false');
                mobileMenu.style.display = 'none';
            });
        });
    }
});