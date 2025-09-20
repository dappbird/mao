import { getLogger } from "pinus";
import { MathUtils } from "../../api/math/MathUtils";
import { HashMap } from "../../api/struct/HashMap";
import { E_DropActivityTag } from "../defs/drop/E_DropActivityTag";
import { CDDrop } from "../excel/CDDrop";
import { CDDropGroup } from "../excel/CDDropGroup";
import { SDActivity } from "../server/SDActivity";
import { Player } from "../struct/Player";
import { CEDropGroup } from "./CEDropGroup";


/**
 * 扩展-掉落
 */
export abstract class CEDrop {

    /**数据-掉落组 */
    private static readonly dropTeam = new HashMap<number, CDDrop[]>();


    /**初始化 */
    public static init(): void {
        const vs = CDDrop.datas.getValues();
        for (let i = 0, len = vs.length; i < len; i++) {
            let list = this.dropTeam.get(vs[i].dropid);
            if (!list) {
                list = [];
                this.dropTeam.put(vs[i].dropid, list);
            }
            list.push(vs[i]);
        }
    }


    /** 获取数据*/
    public static getTeamData(teamId: number): CDDrop[] {
        return this.dropTeam ? this.dropTeam.get(teamId) : null;
    }


    /**
     * 获取可能掉落
     * @param dropGroupId 
     */
    public static getPossibleDropConfigList(
        player: Player,
        dropGroupId: number,
        outList: CDDrop[] = []
    ): CDDrop[] {

        const groupConfig = CDDropGroup.getData(dropGroupId);

        //有多组的时候-每件都掉
        if (groupConfig) {
            const teamList = CEDropGroup.getTeamList(groupConfig.dropGroupid);
            if (teamList && teamList.length > 0) {
                for (let n = 0, len = teamList.length; n < len; n++) {
                    const list = CEDrop.getTeamData(teamList[n]);
                    if (!list) {
                        continue;
                    }
                    for (let i = 0, len = list.length; i < len; i++) {
                        const dropConfig = list[i];
                        if (outList.indexOf(dropConfig) >= 0) {
                            continue;
                        }

                        if (dropConfig.activityTag === E_DropActivityTag.AddDrop) {
                            if (groupConfig.activityid === 0
                                || !SDActivity.isOpen(player, groupConfig.activityid)) {
                                continue;       //没有开启的活动不掉落
                            }
                        }

                        outList.push(list[i]);
                    }
                }
            }
        }

        //没有分组，就掉落自身
        if (0 >= outList.length) {
            let teamList = CEDrop.getTeamData(dropGroupId);
            if (!teamList) {
                const dropConfig = CDDrop.getData(dropGroupId);
                if (dropConfig) {
                    teamList = CEDrop.getTeamData(dropConfig.dropid);
                }
            }
            if (teamList) {
                for (let i = 0, len = teamList.length; i < len; i++) {
                    const dropConfig = teamList[i];
                    if (outList.indexOf(dropConfig) >= 0) {
                        continue;
                    }
                    if (dropConfig.activityTag === E_DropActivityTag.AddDrop) {
                        if (groupConfig.activityid === 0
                            || !SDActivity.isOpen(player, groupConfig.activityid)) {
                            continue;       //没有开启的活动不掉落
                        }
                    }

                    outList.push(dropConfig);
                }
            }
        }

        if (0 >= outList.length) {
            console.error('掉落配置 group id = ' + dropGroupId + '， 0 掉落');
        }

        return outList;
    }


    //client-export-end (客户端以下代码不导出)

    /**已经警告过的id */
    private static readonly warnDropGroupID: number[] = [];
    /**已经警告过的id */
    private static readonly warnDropId: number[] = [];

    /**
    * 获取掉落
    * @param player 
    * @param dropGroupId 
    * @param dropCount
    */
    public static getDropConfigListByGroupId(
        player: Player,
        dropGroupId: number,
        dropCount = 1,
        fromDrop = false
    ): CDDrop[] {

        const groupConfig = CDDropGroup.getData(dropGroupId);
        if (!groupConfig) {
            if (this.warnDropGroupID.indexOf(dropGroupId) === -1) {
                this.warnDropGroupID.push(dropGroupId);
                getLogger('excel').error('can not find drop group config with id = ' + dropGroupId);
            }

            if (fromDrop) {
                return [];      //防止递归死循环
            }

            const list = this.getDropConfigListByDropId(player, dropGroupId, dropCount);
            return list;
        }

        const groupId = groupConfig.dropGroupid;
        const teamList = CEDropGroup.getTeamList(groupId);

        //伪随掉落
        if (teamList && teamList.length > 0) {
            const index = player.getDropGroupIndex(groupId);
            const list: CDDrop[] = [];
            for (let i = 0; i < dropCount; i++) {
                const idx = (index + i) % teamList.length;
                this.getDropListByTeamId(player, teamList[idx], 1, list);
            }
            player.putDropGroupIndex(groupId, (index + dropCount) % teamList.length);
            return list;
        }
        else {
            const list = this.getDropListByTeamId(player, dropGroupId, dropCount);
            return list;
        }
    }


    /**
     * 获取掉落
     * @param player 
     * @param dropId 
     * @param dropCount
     */
    private static getDropConfigListByDropId(
        player: Player,
        dropId: number,
        dropCount = 1
    ): CDDrop[] {

        const dropConfig = CDDrop.getData(dropId);
        if (!dropConfig) {
            return [];
        }

        const groupConfig = CDDropGroup.getData(dropConfig.dropid);
        let list: CDDrop[] = null;

        if (groupConfig) {
            list = this.getDropConfigListByGroupId(player, dropConfig.dropid, dropCount, true);
        }
        else {
            list = this.getDropListByTeamId(player, dropConfig.dropid, dropCount);
        }

        return list;
    }


    /**
     * 获取掉落
     * @param dropTeamId 
     * @param dropCount 
     * @param list 
     * @returns 
     */
    private static getDropListByTeamId(
        player: Player,
        dropTeamId: number,
        dropCount: number,
        list: CDDrop[] = []
    ): CDDrop[] {

        const dropList = CEDrop.getTeamData(dropTeamId);
        if (!dropList) {
            if (this.warnDropId.indexOf(dropTeamId) === -1) {
                this.warnDropId.push(dropTeamId);
                getLogger('excel').error('can not find drop group with id = ' + dropTeamId + '.');
            }
            return list;
        }

        for (let n = 0; n < dropCount; n++) {

            const rand = MathUtils.random(0, 10000);

            for (let i = 0, len = dropList.length; i < len; i++) {
                const config = dropList[i];
                if (rand < config.rateLow || rand > config.rateUp) {
                    continue;
                }

                //活动限制
                if (config.dropid > 0 && config.activityTag === E_DropActivityTag.AddDrop) {
                    const groupConfig = CDDropGroup.getData(config.dropid);
                    if (groupConfig && groupConfig.activityid > 0) {
                        if (!SDActivity.isOpen(player, groupConfig.activityid)) {
                            continue;
                        }
                    }
                }

                list.push(config);
            }
        }

        return list;
    }
}