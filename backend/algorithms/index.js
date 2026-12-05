import FIFO from "./FIFO.js"
import SJF from "./SJF.js"
import roundRobin from "./roundRobin.js"
import priority from "./priority.js"
import EDF from "./EDF.js"
import CFS from "./CFS.js"

const availableAlgorithms = {
    "FIFO": FIFO,
    "SJF": SJF,
    "Round Robin": roundRobin,
    "Priority": priority,
    "EDF": EDF,
    "CFS": CFS
}

export { availableAlgorithms }
