// Blog article content
const articles = {
    technology: {
        title: "Technology in Our Life",
        text: "Technology plays an important role in our everyday life. It helps us communicate, learn new skills, work faster and discover new opportunities."
    },

    education: {
        title: "Importance of Education",
        text: "Education gives us knowledge, confidence and skills. It helps us achieve our dreams and build a better future."
    },

    lifestyle: {
        title: "Healthy Lifestyle",
        text: "A healthy lifestyle includes good food, regular exercise, proper sleep and positive thinking. Small daily habits make a big difference."
    }
};

// Dark Mode
function toggleTheme() {
    document.body.classList.toggle("dark-mode");

    const button = document.getElementById("themeButton");

    if (document.body.classList.contains("dark-mode")) {
        button.innerText = "☀️ Light Mode";
    } else {
        button.innerText = "🌙 Dark Mode";
    }
}

// Category Filter
let currentCategory = "all";

function filterBlogs(category) {
    currentCategory = category;
    updateBlogs();
}

// Search Blogs
function searchBlogs() {
    updateBlogs();
}

// Update blog cards
function updateBlogs() {
    const searchText = document
        .getElementById("searchInput")
        .value.toLowerCase();

    const cards = document.querySelectorAll(".blog-card");

    let visibleCount = 0;

    cards.forEach(function(card) {
        const category = card.dataset.category;

        const matchesCategory =
            currentCategory === "all" ||
            category === currentCategory;

        const matchesSearch =
            card.innerText.toLowerCase().includes(searchText);

        const isVisible = matchesCategory && matchesSearch;

        card.style.display = isVisible ? "block" : "none";

        if (isVisible) {
            visibleCount++;
        }
    });

    document.getElementById("noResults").hidden =
        visibleCount !== 0;
}

// Read More
function readMore(category) {
    const article = articles[category];

    if (!article) return;

    document.getElementById("articleTitle").innerText =
        article.title;

    document.getElementById("articleText").innerText =
        article.text;

    const modal = document.getElementById("articleModal");

    modal.style.display = "flex";
    modal.setAttribute("aria-hidden", "false");
}

// Close Article
function closeArticle() {
    const modal = document.getElementById("articleModal");

    modal.style.display = "none";
    modal.setAttribute("aria-hidden", "true");
}

// Contact Form
document.getElementById("contactForm").addEventListener(
    "submit",
    function(event) {
        event.preventDefault();

        const name = document
            .getElementById("name")
            .value.trim();

        document.getElementById("formStatus").innerText =
            "Thank you, " + name + "! Your message is ready.";

        this.reset();
    }
);

// Close popup when clicking outside
window.addEventListener("click", function(event) {
    const modal = document.getElementById("articleModal");

    if (event.target === modal) {
        closeArticle();
    }
});

// Close popup using Escape key
window.addEventListener("keydown", function(event) {
    if (event.key === "Escape") {
        closeArticle();
    }
});

// Load blogs from MongoDB backend
async function loadDatabaseBlogs() {
    try {
        const response = await fetch("http://localhost:3001/api/blogs");

        if (!response.ok) {
            throw new Error("Unable to load blogs");
        }

        const data = await response.json();

        const blogs = Array.isArray(data)
            ? data
            : data.blogs || [];

        const container = document.querySelector(".blog-container");

        blogs.forEach(function(blog) {
            const card = document.createElement("article");
            card.className = "blog-card";
            card.dataset.category = "database";

            const content = document.createElement("div");
            content.className = "card-content";

            const title = document.createElement("h3");
            title.textContent = blog.title;

            const description = document.createElement("p");
            description.textContent = blog.content;

            const author = document.createElement("p");
            author.textContent = "By " + blog.author;

            content.appendChild(title);
            content.appendChild(description);
            content.appendChild(author);

            card.appendChild(content);
            container.appendChild(card);
        });

        updateBlogs();

        console.log("MongoDB blogs loaded successfully!");

    } catch (error) {
        console.error("Blog loading error:", error);
    }
}

// Run when page loads
document.addEventListener("DOMContentLoaded", loadDatabaseBlogs);