import { ITimer } from "../../api/timer/ITimer";
import { TimerUtils } from "../../api/timer/TimerUtils";
import { E_MissionGroup } from "../../data/defs/mission/E_MissionGroup";
import { CDMission } from "../../data/excel/CDMission";
import { CDMissionTrial } from "../../data/excel/CDMissionTrial";
import { MyServer } from "../../data/MyServer";
import { SDActivity } from "../../data/server/SDActivity";
import { SDMission } from "../../data/server/SDMission";
import { LanguageUtils } from "../../utils/LanguageUtils";
import { newRecruitsTips } from "./newRecruitsTips";


export class newRecruitsTool {
    /**新兵试炼数据*/
    public static MissionTrialDt: CDMissionTrial[] = null;
    public static MaxLen: number = null;


    /**初始化 */
    public static init() {
        this.MissionTrialDt = CDMissionTrial.datas.getValues();
    }

    /**
     * 获取任务ID通过试炼表ID
     */
    public static getMissionIDListByMissionTriaID(id: number): CDMissionTrial {
        let targetDt = CDMissionTrial.getData(id);
        return targetDt;
    }

    /**所有任务是否都完成
     * 
     * @param id 试炼ID
     * @returns 
     */
    public static isAllComp(id: number): boolean {
        const nowTime = ITimer.getServerTime();
        let missionIDList = this.getMissionIDListByMissionTriaID(id).missionId;
        for (let i = 0; i < missionIDList.length; ++i) {
            if (!CDMission.getData(missionIDList[i])) {
                console.log('CDMission.getData(missionIDList[i])=====null');
                return false;
            }
            let missionID = CDMission.getData(missionIDList[i]).id;
            let isComp = SDMission.isMissionComplete(MyServer.sdPlayer, missionID, nowTime);
            if (!isComp) {
                return false;
            }
        }
        return true;
    }

    /**
     * 活跃度任务数据
     */
    public static getActiveData(): CDMission[] {
        let group = E_MissionGroup.TrialActivity;
        let data: CDMission[] = [];
        let datas = CDMission.datas.getValues();
        for (let i = 0; i < datas.length; ++i) {
            if (datas[i].group == group) {
                data.push(datas[i]);
            }
        }
        return data;
    }

    //最大长度
    private static getMaxLen() {
        if (!this.MaxLen) {
            this.MaxLen = CDMissionTrial.datas.getValues().length;
        }
        return this.MaxLen;
    }

    /**倒计时 */
    public static timeRemain(): number {
        const status = SDActivity.getOpenStatus(MyServer.sdPlayer, this.getActivityID());
        let endTime = status.endTime;
        let remainTime = endTime - ITimer.getServerTime();
        return remainTime;
    }

    /**活动是否开启 */
    public static isOpen(sdPlayer) {
        const isOpen = SDActivity.isOpen(sdPlayer, this.getActivityID());
        if (isOpen) {
            return true;
        }
        return false;

    }

    /**活动经过第几天
     * 
     * @returns 第几天
     */
    public static getTimeDurDay(): number {
        const status = SDActivity.getOpenStatus(MyServer.sdPlayer, this.getActivityID());
        if (status.startTime <= 0) {
            return 0;
        }
        let durTime = ITimer.getServerTime() - status.startTime;
        let day = TimerUtils.getTimeArray(durTime)[0];
        let max = this.getMaxLen() - 1;
        if (day > max) {
            day = max;
        }
        return day;
    }

    /**活动ID */
    public static getActivityID(): number {
        return 101;
    }

    /**检测任务完成 弹窗*/
    public static checkMissionComp(caller: cc.Node): void {
        let p = MyServer.sdPlayer;
        let isOpen = this.isOpen(p);
        if (!isOpen) {
            return;
        }
        /**已检测列表 */
        let alCheckList: number[] = [];

        ITimer.frameLoop(15, caller, () => {
            const nowTime = ITimer.getServerTime();
            let isShowed = false;
            //第几天
            let idx = this.getTimeDurDay() + 1;
            for (let i = 0; i < idx; ++i) {
                let missionIDList = this.getMissionIDListByMissionTriaID(i + 1).missionId;
                for (let j = 0; j < missionIDList.length; ++j) {
                    let missionID = missionIDList[j];
                    let isComp = SDMission.isMissionComplete(p, missionID, nowTime);
                    let isRewardGetted = SDMission.isRewardGetted(p, missionID);
                    if (isComp && (alCheckList.indexOf(missionID) < 0) && !isRewardGetted) {
                        let d = CDMissionTrial.getData(i + 1);
                        alCheckList.push(missionID);
                        let name = CDMission.getData(missionID).name;
                        let dayStr = '(' + LanguageUtils.getV(d.name) + ')' + LanguageUtils.getV(name);
                        if (!isShowed) {
                            isShowed = true;
                            newRecruitsTips.add(dayStr, i, 5000);
                        }

                    }
                }
            }
        })
    }
}
