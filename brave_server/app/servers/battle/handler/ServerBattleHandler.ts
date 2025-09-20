import { Application, BackendSession } from "pinus";
import { BinarySearch } from "../../../api/math/BinarySearch";
import { Battle } from "../../../battle/Battle";
import { BattleManager } from "../../../battle/BattleManager";
import { DBInfo } from "../../../data/database/DBInfo";
import { DBUtils } from "../../../data/database/DBUtils";
import { E_BattleReportType } from "../../../data/defs/battle/E_BattleReportType";
import { E_TimeConfig } from "../../../data/defs/com/E_TimeConfig";
import { E_DBType } from "../../../data/defs/data_base/E_DBType";
import { E_MsgCode } from "../../../data/defs/proto/E_MsgCode";
import { SDBattle } from "../../../data/server/SDBattle";
import { SDPlayer } from "../../../data/server/SDPlayer";
import { BattleRecords } from "../../../data/struct/BattleRecords";
import { BattleReport } from "../../../data/struct/BattleReport";
import { Player } from "../../../data/struct/Player";


export default function (app: Application) {
    return new ServerBattleHandler(app);
}


/**
 * 服务端战斗协议入口
 */
export class ServerBattleHandler {
    constructor(private app: Application) {
    }


    /**
     * 常规检测
     * @param msg 
     * @param session 
     */
    private commonCheck(msg: any, session: BackendSession): any {
        const id: number = msg.battle_id;
        const playerId = Number(session.uid);

        const battle = BattleManager.getBattle(id);
        if (!battle) {
            return {
                c: E_MsgCode.BattleNotFound,
                i: id
            }
        }

        if (battle.leftPlayerId !== playerId) {
            return {
                c: E_MsgCode.BattleNotBelongYou,
                i: playerId
            }
        }

        return battle;
    }


    /**
     * 拉取战报
     * @param msg 
     * @param session 
     */
    public async pullRecord(msg: any, session: BackendSession) {
        const battle: Battle = this.commonCheck(msg, session);
        if (!(battle instanceof Battle)) {
            return battle;
        }

        const st: number = msg.start_time;
        const et: number = msg.end_time;
        const ks = battle.record.getFrameKeys();
        const vs = battle.record.getFrameValues();

        let idx = BinarySearch.getInsertIndex(ks, st);
        if (!BinarySearch.findEqualWhenInsert) {
            idx++;
        }

        const record = BattleRecords.create();
        for (let i = idx, len = ks.length; i < len && ks[i] <= et; i++) {
            record.putFrame(ks[i], vs[i].clone());
        }

        const content = record.stringify(true);
        record.destroy();

        return {
            c: 0,
            battle_id: msg.battle_id,
            max_time: battle.passTime,
            record: content
        }
    }


    /**
    * 设置战斗速度
    * @param msg 
    * @param session 
    */
    public async setSpeed(msg: any, session: BackendSession) {
        const battle: Battle = this.commonCheck(msg, session);
        if (!(battle instanceof Battle)) {
            return battle;
        }

        const speed: number = msg.speed;
        if (speed !== 1 && speed !== 2 && speed !== 3) {
            return {
                c: E_MsgCode.BattleSpeedError,
                i: speed
            }
        }

        const bt = battle.REPORT_TYPE;
        if (bt !== E_BattleReportType.Arena) {
            return {
                c: E_MsgCode.BattleSpeedTypeError,
                i: bt
            }
        }

        //设置成功
        battle.playSpeed = speed;

        return {
            c: 0,
            i: battle.battleId,
            speed: speed
        }
    }


    /**
    * 快速结束战斗
    * @param msg 
    * @param session 
    */
    public async quickFight(msg: any, session: BackendSession) {
        const battle: Battle = this.commonCheck(msg, session);
        if (!(battle instanceof Battle)) {
            return battle;
        }

        battle.update(E_TimeConfig.Month);
        const rv = await this.verify(msg, session);     //直接验证战斗
        return rv;
    }


    /**
    * 获取战斗成果
    * @param msg 
    * @param session 
    */
    public async verify(msg: any, session: BackendSession) {

        const runInClient = msg.run_in_client === 1;

        if (runInClient) {
            const attrs = msg.battle_attrs;
            const report = BattleReport.create().parse(msg.report);
            const record = BattleRecords.create().parse(msg.record);

            const r = await SDBattle.verifyBattle(this.app, session, attrs, report, record);
            report.destroy();
            record.destroy();

            return r;
        }
        else {

            const battle: Battle = this.commonCheck(msg, session);
            if (!(battle instanceof Battle)) {
                return battle;
            }

            const r = await SDBattle.verifyBattle(this.app, session, battle.getAttribute(), battle.report, battle.record);

            return r;
        }
    }


    /**
    * 战报
    * @param msg 
    * @param session 
    */
    public async report(msg: any, session: BackendSession) {
        const reportType: E_BattleReportType = msg.reportType || E_BattleReportType.MainStage;
        const enemyType: number = msg.enemy_type || 0;
        const enemyId: number = msg.enemy_id || 0;
        const replayId: number = msg.replay_id || 0;
        const runInClient = msg.run_in_client === 1;

        return await SDPlayer.lockSelfProcess(this.app, session, async (player: Player) => {
            const r = await SDBattle.report(this.app, session, player, reportType, enemyType, enemyId, replayId, runInClient);
            return r;
        });
    }


    /**
     * 获取战斗记录
     * @param msg 
     * @param session 
     * @returns 
     */
    public async getRecord(msg: any, session: BackendSession) {
        const battleId: number = msg.battle_id || 0;
        const db = DBInfo.create().init(E_DBType.Battle, battleId, 0);

        await DBUtils.load(this.app, session, db);

        const content = db.dbJsonData;
        db.destroy();

        return {
            c: 0,
            db: content
        }
    }
}