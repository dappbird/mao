import { Application, BackendSession } from "pinus";
import { ITimer } from "../../../api/timer/ITimer";
import { E_HandBookStatus } from "../../../data/defs/hand_book/E_HandBookStatus";
import { E_MsgCode } from "../../../data/defs/proto/E_MsgCode";
import { CDHandBook } from "../../../data/excel/CDHandBook";
import { SDActivity } from "../../../data/server/SDActivity";
import { SDDrop } from "../../../data/server/SDDrop";
import { SDPlayer } from "../../../data/server/SDPlayer";
import { Player } from "../../../data/struct/Player";
import { ExceptionUtils } from "../../../utils/ExceptionUtils";


export default function (app: Application) {
    return new Other(app);
}


/**
 * 其他零零碎碎
 */
export class Other {
    constructor(private app: Application) {
    }


    /**
    * 设置客户端信息
    * @param msg 
    * @param session 
    * @returns 
    */
    public async setClientInfo(msg: any, session: BackendSession) {
        const k: string = msg.info_key;
        const v: string = msg.info_value;

        if (!k) {
            return {
                c: E_MsgCode.ParamError
            };
        }

        return await SDPlayer.lockSelfProcess(this.app, session, (player: Player) => {
            if (v) {
                player.clientStorage.putInfo(k, v);
            }
            else {
                player.clientStorage.removeInfo(k);
            }
            return {
                c: 0,
                info_key: k
            };
        });
    }


    /**
    * 更新活动
    * @param msg 
    * @param session 
    * @returns 
    */
    public async updateActivity(msg: any, session: BackendSession) {
        return await SDPlayer.lockSelfProcess(this.app, session, (player: Player) => {
            SDActivity.updateActivityStatus(player);
            return {
                c: 0
            };
        });
    }


    /**
     * 图鉴奖励
     * @param msg 
     * @param session 
     * @returns 
     */
    public async getHandBookReward(msg: any, session: BackendSession) {
        const id: number = msg.id || 0;
        const config = CDHandBook.getData(id);
        if (!config) {
            return ExceptionUtils.addMsgErrorInfo({
                c: E_MsgCode.HandBookConfigNotFound,
                i: id
            });
        }

        return await SDPlayer.lockSelfProcess(this.app, session, (player: Player) => {
            const status = player.handBook.getStatus(id);

            if (status === E_HandBookStatus.Undo) {
                return ExceptionUtils.addMsgErrorInfo({
                    c: E_MsgCode.HandBookUndo,
                    i: id
                });
            }

            if (status === E_HandBookStatus.Done) {
                return ExceptionUtils.addMsgErrorInfo({
                    c: E_MsgCode.HandBookDone,
                    i: id
                });
            }

            const dropInfo = SDDrop.givePlayerDefaultDrop(player, config.reward);
            player.handBook.putStatus(id, E_HandBookStatus.Done);

            return {
                c: 0,
                i: id,
                drop: dropInfo
            };
        });
    }


    /**
    * 获取服务器时间
    * @param msg 
    * @param session 
    * @returns 
    */
    public async getServerTime(msg: any, session: BackendSession) {
        return {
            c: 0,
            t: ITimer.getServerTime(),
            ct:msg.time
        };
    }


    /**
     * 测试
     * @param msg 
     * @param session 
     * @returns 
     */
    public async test(msg: any, session: BackendSession) {
        const idx: number = msg.index;
        return await SDPlayer.lockSelfProcess(this.app, session, (player: Player) => {
            return {
                c: 0,
                info: ITimer.getServerTime(),
                index: idx + 1
            };
        });
    }
}