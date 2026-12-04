//DOM Elements
// Screens
const startScreen = document.getElementById("start-screen")
const paramsScreen = document.getElementById("params-screen")
const processScreen = document.getElementById("process-screen")
const simulationScreen = document.getElementById("box")

// Containers
const processContainer = document.getElementById("process-container")

// Buttons
const startButton = document.getElementById("start-btn")
const paramsButton = document.getElementById("params-btn")
const processButton = document.getElementById("process-btn")
const retrocedeButton = document.getElementById("voltar-btn")

// Inputs
const inputNProcess = document.getElementById("n-process")
const selectEscalonador = document.getElementById("escalonador")
const quantum = document.getElementById("quantum")

// Tabela
const timeExecution = document.getElementById("time")
const quantProcess = document.getElementById("quantProcess")

// Messages
const paramsMessage = document.getElementById("message")

// event list
startButton.addEventListener("click", startQuiz)

/*function retrocede(currentScreen, beforeScreen) {
    currentScreen.classList.remove("active")
    beforeScreen.classList.add("active")
}*/

function startQuiz() {
    startScreen.classList.remove("active")
    paramsScreen.classList.add("active")

    paramsButton.addEventListener("click", showProcess)
}
var nProcess;

function showProcess () {
    paramsScreen.classList.remove("active")
    processScreen.classList.add("active")

    nProcess = inputNProcess.value;
    document.getElementById("num-process").innerHTML = nProcess;

    let i = 1;
    while (i <= nProcess) {
        processContainer.innerHTML += "<div id=\"box-process"+ i +"\">"+
        "<h3>Chegada P"+ i +"</h3><input type=\"number\" placeholder=\"Apenas números naturais\" id=\"tc-"+ i +"\">"+
        "<h3>Execução P"+ i +"</h3><input type=\"number\" placeholder=\"Apenas números naturais\" id=\"te-"+ i +"\"></div>"
        i = i + 1;
    }
    
    //retrocedeButton.addEventListener("click", retrocede(processScreen, paramsScreen))
    processButton.addEventListener("click", startSimulation)
}

function startSimulation() {
    processScreen.classList.remove("active")
    simulationScreen.classList.add("active")

    timeExecution.innerHTML += "<th scope=\"row\"></th>"

    /* Entre o th deve haver nProcess <td></td> */
    let i = 1;
    while (i <= nProcess) {
        quantProcess.innerHTML += "<tr><th scope=\"col\">P"+ i +"</th></tr>"
        timeExecution.innerHTML += "<th scope=\"row\">"+ i +"</th>"
        i += 1
    }


}