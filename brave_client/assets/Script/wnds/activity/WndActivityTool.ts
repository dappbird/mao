import { E_MissionGroup } from "../../data/defs/mission/E_MissionGroup";
import { CDMission } from "../../data/excel/CDMission";
import { MyServer } from "../../data/MyServer";
import { SDMission } from "../../data/server/SDMission";

export abstract class WndActivityTool {
    /**观影阁任务列表 */
    public static getMissionTask(out: CDMission[]) {
        let missionGroup = E_MissionGroup.WatchAD;
        let missions = CDMission.datas.getValues();
        for (let i = 0; i < missions.length; ++i) {
            if (missions[i].group === missionGroup) {
                out.push(missions[i]);
            }
        }

        return out;
    }
    /** 当前运行的任务*/
    public static getCurRunMissionTask(out: CDMission[]): CDMission {
        for (let i = 0; i < out.length; ++i) {
            let isGetted = SDMission.isRewardGetted(MyServer.sdPlayer, out[i].id);
            if (!isGetted) {
                return out[i];
            }
        }
        return undefined;
    }
}