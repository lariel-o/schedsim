import { Process } from "../backend/process.js"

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
const backButton = document.getElementById("voltar-btn")

// Inputs
const inputNProcess = document.getElementById("n-process")
const selectEscalonador = document.getElementById("escalonador")
const quantum = document.getElementById("quantum")
//const prioridade = document.getElementById("prioridade")

// Tabela
const timeExecution = document.getElementById("time")
const quantProcess = document.getElementById("quantProcess")

// Messages
const paramsMessage = document.getElementById("message")
const processMessage = document.getElementById("process-msg")

// Titles
const escalonadorInfo = document.getElementById("escalonador-info")

var activeScreen = 0
// event list
startButton.addEventListener("click", startQuiz)
backButton.addEventListener("click", backScreen)

function backScreen() {
    if (activeScreen === 1) {
        paramsScreen.classList.remove("active")
        startScreen.classList.add("active")
        activeScreen -= 1
    } else if (activeScreen === 2) {
        processScreen.classList.remove("active")
        paramsScreen.classList.add("active")
        activeScreen -= 1
    } else if (activeScreen === 3) {
        simulationScreen.classList.remove("active")
        processScreen.classList.add("active")
        activeScreen -= 1
    }
}

function startQuiz() {
    startScreen.classList.remove("active")
    paramsScreen.classList.add("active")

    activeScreen += 1
    paramsButton.addEventListener("click", testParams)
}

var nProcess;

function testParams () {
    nProcess = inputNProcess.value;
    document.getElementById("num-process").innerHTML = nProcess;

    if (((selectEscalonador.value === "valor1" || selectEscalonador.value === "valor2" || selectEscalonador.value === "valor5") && nProcess > 0) || 
        ((selectEscalonador.value === "valor3" || selectEscalonador.value === "valor4") && quantum.value > 0 && nProcess > 0)) {
        showProcess()
    } else {
        paramsMessage.innerHTML = "Verique os dados novamente"
        testParams()
    }
}

var escalonador
function showProcess () {
    paramsScreen.classList.remove("active")
    processScreen.classList.add("active")
    activeScreen += 1

    nProcess = inputNProcess.value;
    document.getElementById("num-process").innerHTML = nProcess;
    escalonador = selectEscalonador.value

    let i = 1;
    if ( escalonador === "valor4") {
        while (i <= nProcess) {
            processContainer.innerHTML += "<div id=\"box-process"+ i +"\">"+
            "<h3>Chegada P"+ i +"</h3><input type=\"number\" placeholder=\"Apenas números naturais\" id=\"tc-"+ i +"\">"+
            "<h3>Execução P"+ i +"</h3><input type=\"number\" placeholder=\"Apenas números naturais\" id=\"te-"+ i +"\">" +
            "<h3>Deadline P"+ i +"</h3><input type=\"number\" placeholder=\"Apenas números naturais\" id=\"d-"+ i +"\"></div>"
            i = i + 1;
        } 
    } else if (escalonador === "valor1" || escalonador === "valor2" || escalonador === "valor3") {
       while (i <= nProcess) {
            processContainer.innerHTML += "<div id=\"box-process"+ i +"\">"+
            "<h3>Chegada P"+ i +"</h3><input type=\"number\" placeholder=\"Apenas números naturais\" id=\"tc-"+ i +"\">"+
            "<h3>Execução P"+ i +"</h3><input type=\"number\" placeholder=\"Apenas números naturais\" id=\"te-"+ i +"\"></div>"
            i = i + 1;
        } 
    } else if (escalonador === "valor5") {
        while (i <= nProcess) {
            processContainer.innerHTML += "<div id=\"box-process"+ i +"\">"+
            "<h3>Chegada P"+ i +"</h3><input type=\"number\" placeholder=\"Apenas números naturais\" id=\"tc-"+ i +"\">"+
            "<h3>Execução P"+ i +"</h3><input type=\"number\" placeholder=\"Apenas números naturais\" id=\"te-"+ i +"\">" +
            "<h3>Prioridade P"+ i +"</h3><input type=\"number\" placeholder=\"Apenas números naturais\" id=\"p-"+ i +"\"></div>"
            i = i + 1;
        }
    }

    //Deve executar testProcesses(), porém não tive tempo de garantir o preenchimento dos dados
    processButton.addEventListener("click", startSimulation)
}

function testProcesses () {
    var i = 1;
    var chegada
    var execução

    processMessage.innerHTML = test.value
    if (selectEscalonador.value === valor1) {
        var isDataCorrect = true
        while (i <= nProcess) {
            chegada = document.getElementById("tc-"+i)
            execução = document.getElementById("te-"+i)

            if (!(chegada.value >= 0 && execução.value > 0)) {
                processMessage.innerHTML = "Preencha todos os dados do processo " + i
                i = nProcess + 1
                isDataCorrect = false
            }
            
            i += 1
        } 
        if (isDataCorrect) {
            startSimulation()
        } else {
            testProcesses()
        }
    }
    
}

function startSimulation() {
    processScreen.classList.remove("active")
    simulationScreen.classList.add("active")
    activeScreen += 1

    timeExecution.innerHTML += "<th scope=\"row\"></th>"

    /* Entre o th deve haver nProcess <td></td> */
    let i = 1;
    while (i <= nProcess) {
        quantProcess.innerHTML += "<tr><th scope=\"col\">P"+ i +"</th></tr>"
        timeExecution.innerHTML += "<th scope=\"row\">"+ i +"</th>"
        i += 1
    }

}