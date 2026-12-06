const SCREEN_ORDER = ["start", "params", "processes", "simulation"]

// Manages SPA screen transitions, back-button state, and navigation listeners
class SpaRouter {
    screens = {}
    currentIndex = 0
    listeners = []

    constructor() {
        this.screens = {
            start: document.getElementById("start-screen"),
            params: document.getElementById("params-screen"),
            processes: document.getElementById("process-screen"),
            simulation: document.getElementById("box")
        }

        this.backButton = document.getElementById("voltar-btn")
        this.backButton?.addEventListener("click", () => this.back())

        this.syncUI()
    }

    get currentScreen() {
        return SCREEN_ORDER[this.currentIndex]
    }

    onScreenChange(callback) {
        if (typeof callback !== "function")
            return () => {}

        this.listeners.push(callback)

        return () => {
            const index = this.listeners.indexOf(callback)
            if (index !== -1)
                this.listeners.splice(index, 1)
        }
    }

    navigateTo(targetScreen) {
        const targetIndex = SCREEN_ORDER.indexOf(targetScreen)
        if (targetIndex === -1 || targetIndex === this.currentIndex)
            return

        const previousScreen = this.currentScreen
        this.currentIndex = targetIndex

        this.syncUI()
        this.notifyListeners(previousScreen, targetScreen)
    }

    next() {
        if (this.currentIndex < SCREEN_ORDER.length - 1) {
            this.navigateTo(SCREEN_ORDER[this.currentIndex + 1])
        }
    }

    back() {
        if (this.currentIndex > 0) {
            this.navigateTo(SCREEN_ORDER[this.currentIndex - 1])
        }
    }

    syncUI() {
        const activeName = this.currentScreen

        for (const [name, element] of Object.entries(this.screens)) {
            if (!element) continue
            element.classList.toggle("active", name === activeName)
        }

        if (this.backButton) {
            this.backButton.classList.toggle("hidden", activeName === "start")
        }
    }

    notifyListeners(from, to) {
        for (const listener of this.listeners) {
            listener({ from, to })
        }
    }
}

const spaRouter = new SpaRouter()

export { spaRouter }
