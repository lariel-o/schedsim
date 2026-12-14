const SJF = ({ readyList, runningProcess, chooseProcess }) => {
    if(!runningProcess) {
        // Verify if exist anything in readyList
        if(readyList.length != 0) {
            let shortestIndice = 0

            for(let i = 1; i < readyList.length; i++) {
                const currentProcess = readyList[i]
                const shortestProcess = readyList[shortestIndice]

                const isShorter = currentProcess.finishAfter < shortestProcess.finishAfter
                const isTieWithEarlierArrival =
                    currentProcess.finishAfter === shortestProcess.finishAfter &&
                    currentProcess.startsAt < shortestProcess.startsAt

                if(isShorter || isTieWithEarlierArrival) {
                    shortestIndice = i
                }
            }

            chooseProcess(shortestIndice)
        }
    }
}

export default SJF
