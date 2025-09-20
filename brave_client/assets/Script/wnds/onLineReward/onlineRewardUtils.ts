import { ITimer } from "../../api/timer/ITimer";
import { CDMission } from "../../data/excel/CDMission";
import { MyServer } from "../../data/MyServer";
import { SDMission } from "../../data/server/SDMission";

/**
 * 在线奖励工具类
 */
export class onlineRewardUtils {

    /**获取显示时间
     * 
     * @param curData 
     * @returns 
     */
    public static getTimeStr(curData: CDMission): string {
        const progress: number[] = [];
        SDMission.getMissionProgress(MyServer.sdPlayer, curData, ITimer.getServerTime(), progress);
        let onlineT: number = progress[0];
        let targetT: number = progress[1];
        let time = targetT - onlineT;
        let min = Math.floor(time / 60);
        let minStr = '' + min;
        let second = time % 60;
        let secondStr = '' + second;
        if (min < 10) {
            minStr = '0' + min;
        }
        if (second < 10) {
            secondStr = '0' + second;
        }
        return minStr + ':' + secondStr;
    }
}
