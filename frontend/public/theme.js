// Aplica o tema salvo antes da primeira pintura. Arquivo separado porque a política de segurança recusa script embutido.
;(() => {
    const dark = localStorage.getItem("theme") !== "light"
    document.documentElement.classList.toggle("dark", dark)
    document.documentElement.classList.toggle("light", !dark)
})()
