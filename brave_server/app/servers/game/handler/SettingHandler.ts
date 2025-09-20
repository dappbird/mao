import { Application, BackendSession } from "pinus";
import { ITimer } from "../../../api/timer/ITimer";
import { DBInfo } from "../../../data/database/DBInfo";
import { E_GameConfig } from "../../../data/defs/com/E_GameConfig";
import { E_TimeConfig } from "../../../data/defs/com/E_TimeConfig";
import { E_DBType } from "../../../data/defs/data_base/E_DBType";
import { E_LordGlobal } from "../../../data/defs/lord/E_LordGlobal";
import { E_MsgCode } from "../../../data/defs/proto/E_MsgCode";
import { CDItem } from "../../../data/excel/CDItem";
import { CDLordGlobal } from "../../../data/excel/CDLordGlobal";
import { CDSettingsHead } from "../../../data/excel/CDSettingsHead";
import { SDDrop } from "../../../data/server/SDDrop";
import { SDItem } from "../../../data/server/SDItem";
import { SDPet } from "../../../data/server/SDPet";
import { SDPlayer } from "../../../data/server/SDPlayer";
import { Player } from "../../../data/struct/Player";
import { RoleList } from "../../../data/struct/RoleList";
import { ExceptionUtils } from "../../../utils/ExceptionUtils";
import { LockerUtils } from "../../../utils/LockerUtils";


export default function (app: Application) {
    return new SettingHandler(app);
}


/**
 * 设置
 */
export class SettingHandler {
    constructor(private app: Application) {
    }


    /**
     * 更名
     * @param msg 
     * @param session 
     * @returns 
     */
    public async setName(msg: any, session: BackendSession) {
        const newNickname: string = msg.nickname;

        return await SDPlayer.lockSelfProcess(this.app, session, async (player: Player) => {

            //同名
            if (player.playerInfo.nickname === newNickname) {
                return ExceptionUtils.addMsgErrorInfo({
                    c: 1
                });
            }

            //消耗资源
            const costItemID = CDLordGlobal.getData(E_LordGlobal.SetNameItemID).value;
            const costItemNum = CDLordGlobal.getData(E_LordGlobal.SetNameItemCost).value;

            if (player.playerInfo.setNameCount > 0) {
                const itemConfig = CDItem.getData(costItemID);
                if (!itemConfig) {
                    return ExceptionUtils.addMsgErrorInfo({
                        c: E_MsgCode.ItemConfigNotFind,
                        i: costItemID,
                    });
                }

                //道具不足
                const count = player.getItemNum(costItemID);
                if (count < costItemNum) {
                    return ExceptionUtils.addMsgErrorInfo({
                        c: E_MsgCode.ItemNotEnough,
                        i: costItemID,
                        have: count,
                        need: costItemNum
                    });
                }
            }

            const nowTime = ITimer.getServerTime();

            //修改太频繁
            {
                const delay = CDLordGlobal.getData(E_LordGlobal.ResetNameCD).value * E_TimeConfig.Second;
                if (nowTime < player.playerInfo.lastSetNameTime + delay) {
                    return ExceptionUtils.addMsgErrorInfo({
                        c: 4        //修改太频繁
                    });
                }
            }

            //重名
            const succ = await this.app.rpc.data.RedisUtils.hsetnx(session, 0, E_GameConfig.UNIQUE_ID_NICKNAME, newNickname, player.userId + '');
            if (!succ) {
                return ExceptionUtils.addMsgErrorInfo({
                    c: 2            //重名
                });
            }

            //角色列表同步更新名称
            const success = await LockerUtils.process(
                this.app,
                session,
                [DBInfo.create().init(E_DBType.RoleList, player.userId)],
                async (datas: DBInfo[]) => {
                    const rl: RoleList = datas[0].classData;
                    const list = rl.getRoleList();
                    for (let i = list.length - 1; i >= 0; i--) {
                        if (list[i].playerId === player.playerId) {
                            list[i].nickname = newNickname;
                        }
                    }
                    return true;
                }
            );

            //角色列表改名不成功
            if (!success) {
                await this.app.rpc.data.RedisUtils.hdel(session, 0, E_GameConfig.UNIQUE_ID_NICKNAME, newNickname);
                return ExceptionUtils.addMsgErrorInfo({
                    c: 3            //列表改名不成功
                });
            }

            //更改成功
            const oldName = player.playerInfo.nickname;
            player.playerInfo.nickname = newNickname;
            player.playerInfo.lastSetNameTime = nowTime;
            if (player.playerInfo.setNameCount > 0) {
                SDItem.updateItemNum(player, costItemID, -costItemNum, nowTime);
            }
            player.playerInfo.setNameCount++;
            await this.app.rpc.data.RedisUtils.hdel(session, 0, E_GameConfig.UNIQUE_ID_NICKNAME, oldName);

            return {
                c: 0,
                nickname: newNickname,
                oldName: oldName
            };
        });
    }


    /**
    * 更改头像
    * @param msg 
    * @param session 
    * @returns 
    */
    public async setHeadIcon(msg: any, session: BackendSession) {
        const icon_id: number = msg.icon_id;
        return await SDPlayer.lockSelfProcess(this.app, session, async (player: Player) => {

            //与当前一致
            if (player.playerInfo.headIcon === icon_id) {
                return ExceptionUtils.addMsgErrorInfo({
                    c: 1
                });
            }

            //是否拥有
            const config = CDSettingsHead.getData(icon_id);
            if (!config) {
                return ExceptionUtils.addMsgErrorInfo({
                    c: E_MsgCode.SettingHeadIconConfigNotFound,
                    i: icon_id,
                });
            }

            if (config.type > 0) {
                if (1 === config.type) {
                    if (0 === SDPet.getPetIdByConfigId(player, config.id, false)) {
                        return ExceptionUtils.addMsgErrorInfo({
                            c: 2,
                            i: icon_id,
                        });
                    }
                }
                else if (2 === config.type) {
                    //TODO 皮肤
                    return ExceptionUtils.addMsgErrorInfo({
                        c: 3,
                        i: icon_id,
                    });
                }
            }

            player.playerInfo.headIcon = icon_id;

            return {
                c: 0,
                icon_id: icon_id
            };
        });
    }


    /**
     * 使用兑换码
     * @param msg 
     * @param session 
     * @returns 
     */
    public async useExchangeCode(msg: any, session: BackendSession) {
        const code: string = msg.code;
        return await SDPlayer.lockSelfProcess(this.app, session, async (player: Player) => {

            //查数据库，找到指定兑换码的信息




            //TODO 更新与掉落
            const drop = SDDrop.create();



            const dropInfo = SDDrop.giveDropToPlayer(player, drop);


            return {
                c: 0,
                drop: dropInfo
            };
        });
    }
}