const EDF = ({ readyList, runningProcess, chooseProcess, quantumReached }) => {
    if(!runningProcess || quantumReached) {
        if(readyList.length === 0)
            return

        let earliestIndice = 0
        let earliestDeadline = readyList[0].deadlineAfter ?? Infinity

        for(let i = 1; i < readyList.length; i++) {
            const currentDeadline = readyList[i].deadlineAfter ?? Infinity

            if(currentDeadline < earliestDeadline) {
                earliestDeadline = currentDeadline
                earliestIndice = i
            }
        }

        if(!runningProcess) {
            chooseProcess(earliestIndice)
            return
        }

        const runningDeadline = runningProcess.deadlineAfter ?? Infinity

        if(earliestDeadline < runningDeadline) {
            chooseProcess(earliestIndice)
        }
    }
}

export default EDF
