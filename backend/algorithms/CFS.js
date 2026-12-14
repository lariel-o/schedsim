const CFS = ({ readyList, runningProcess, chooseProcess }) => {
    if(readyList.length === 0)
        return

    let lowestVruntimeIndice = 0

    for(let i = 1; i < readyList.length; i++) {
        if(readyList[i].vruntime < readyList[lowestVruntimeIndice].vruntime) {
            lowestVruntimeIndice = i
        }
    }

    if(!runningProcess || readyList[lowestVruntimeIndice].vruntime < runningProcess.vruntime) {
        chooseProcess(lowestVruntimeIndice)
    }
}

export default CFS
