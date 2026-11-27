
// ======================================
// VOXORA AI - WEBSITE JAVASCRIPT
// ======================================


// 1. MOBILE NAVIGATION

const menuToggle = document.getElementById("menuToggle");
const navMenu = document.getElementById("navMenu");

menuToggle.addEventListener("click", () => {
    const isOpen = navMenu.classList.toggle("active");

    menuToggle.setAttribute("aria-expanded", String(isOpen));
    menuToggle.textContent = isOpen ? "✕" : "☰";
});


// 2. CLOSE MENU AFTER CLICKING A LINK

document.querySelectorAll("#navMenu a").forEach(link => {
    link.addEventListener("click", () => {
        navMenu.classList.remove("active");

        menuToggle.setAttribute("aria-expanded", "false");
        menuToggle.textContent = "☰";
    });
});


// 3. AUTOMATIC COPYRIGHT YEAR

const yearElement = document.getElementById("year");

if (yearElement) {
    yearElement.textContent = new Date().getFullYear();
}


// 4. WHATSAPP CONTACT

// Indian country code (91) + your 10-digit mobile number
const whatsappNumber = "917975511818";

// Pre-filled WhatsApp message
const message = encodeURIComponent(
    "Hello VOXORA AI! I am interested in your AI automation services. I would like to discuss my business requirements."
);

// Get WhatsApp button
const whatsappLink = document.getElementById("whatsappLink");

// Connect WhatsApp button
if (whatsappLink) {
    whatsappLink.href =
        `https://wa.me/${whatsappNumber}?text=${message}`;

    whatsappLink.target = "_blank";
    whatsappLink.rel = "noopener noreferrer";
}

console.log("VOXORA AI website JavaScript loaded successfully!");
