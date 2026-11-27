
/* =========================================
   VOXORA AI - WEBSITE JAVASCRIPT
   ========================================= */


/* 1. MOBILE NAVIGATION */

const menuToggle = document.getElementById("menuToggle");
const navMenu = document.getElementById("navMenu");

if (menuToggle && navMenu) {

  menuToggle.addEventListener("click", () => {

    const isOpen = navMenu.classList.toggle("active");

    menuToggle.classList.toggle("active", isOpen);

    menuToggle.setAttribute(
      "aria-expanded",
      String(isOpen)
    );

    menuToggle.setAttribute(
      "aria-label",
      isOpen ? "Close navigation" : "Open navigation"
    );

  });


  // Close mobile menu when a link is clicked

  document.querySelectorAll("#navMenu a").forEach(link => {

    link.addEventListener("click", () => {

      navMenu.classList.remove("active");
      menuToggle.classList.remove("active");

      menuToggle.setAttribute("aria-expanded", "false");
      menuToggle.setAttribute("aria-label", "Open navigation");

    });

  });


  // Close menu when clicking outside

  document.addEventListener("click", event => {

    const clickedInside =
      navMenu.contains(event.target) ||
      menuToggle.contains(event.target);

    if (!clickedInside) {
      navMenu.classList.remove("active");
      menuToggle.classList.remove("active");
      menuToggle.setAttribute("aria-expanded", "false");
      menuToggle.setAttribute("aria-label", "Open navigation");
    }

  });

}


/* 2. AUTOMATIC COPYRIGHT YEAR */

const yearElement = document.getElementById("year");

if (yearElement) {
  yearElement.textContent = new Date().getFullYear();
}


/* 3. SCROLL REVEAL ANIMATIONS */

const revealElements = document.querySelectorAll(".reveal");

if ("IntersectionObserver" in window) {

  const revealObserver = new IntersectionObserver(
    (entries, observer) => {

      entries.forEach(entry => {

        if (entry.isIntersecting) {

          entry.target.classList.add("visible");

          observer.unobserve(entry.target);

        }

      });

    },
    {
      threshold: 0.12,
      rootMargin: "0px 0px -35px 0px"
    }
  );

  revealElements.forEach(element => {
    revealObserver.observe(element);
  });

} else {

  // Fallback for older browsers

  revealElements.forEach(element => {
    element.classList.add("visible");
  });

}


/* 4. ACTIVE NAVIGATION ON SCROLL */

const pageSections = document.querySelectorAll(
  "main section[id]"
);

const navigationLinks = document.querySelectorAll(
  ".navbar nav .nav-link"
);

if ("IntersectionObserver" in window) {

  const sectionObserver = new IntersectionObserver(
    entries => {

      entries.forEach(entry => {

        if (entry.isIntersecting) {

          const currentId = entry.target.id;

          navigationLinks.forEach(link => {

            link.classList.toggle(
              "active",
              link.getAttribute("href") === `#${currentId}`
            );

          });

        }

      });

    },
    {
      rootMargin: "-30% 0px -60% 0px"
    }
  );

  pageSections.forEach(section => {
    sectionObserver.observe(section);
  });

}


/* 5. BACK TO TOP BUTTON */

const backToTop = document.getElementById("backToTop");

if (backToTop) {

  window.addEventListener("scroll", () => {

    if (window.scrollY > 450) {
      backToTop.classList.add("visible");
    } else {
      backToTop.classList.remove("visible");
    }

  }, { passive: true });


  backToTop.addEventListener("click", () => {

    window.scrollTo({
      top: 0,
      behavior: "smooth"
    });

  });

}


/* 6. WHATSAPP CONTACT */

// India country code + your existing 10-digit number.
// Change this only if you choose a different business number.

const whatsappNumber = "917975511818";

const whatsappMessage =
  "Hello VOXORA AI! I am interested in your AI automation services. I would like to discuss my business requirements.";

const whatsappLink = document.getElementById("whatsappLink");

if (whatsappLink) {

  const message = encodeURIComponent(whatsappMessage);

  whatsappLink.href =
    `https://wa.me/${whatsappNumber}?text=${message}`;

  whatsappLink.target = "_blank";

  whatsappLink.rel = "noopener noreferrer";

}


/* 7. CONSOLE MESSAGE */

console.log(
  "VOXORA AI website loaded successfully!"
);
