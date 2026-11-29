import CFS from "./CFS.js"
import FIFO from "./FIFO.js"
import SJF from "./SJF.js"
import priority from "./priority.js"
import roundRobin from "./roundRobin.js"
import EDF from "./EDF.js"

const avaiableAlgorithms = {
    "FIFO": FIFO,
    "SJF":  SJF,
    "round robin":  roundRobin,
    "priority":  priority,
    "EDF": EDF,
    "CFS": CFS
}

export { avaiableAlgorithms }

