import { Application, FrontendOrBackendSession, RemoterClass } from 'pinus';
import { Battle } from '../../../battle/Battle';
import { BattleManager } from '../../../battle/BattleManager';
import { DBInfo } from '../../../data/database/DBInfo';
import { DBUtils } from '../../../data/database/DBUtils';
import { E_GameConfig } from '../../../data/defs/com/E_GameConfig';
import { E_DBType } from '../../../data/defs/data_base/E_DBType';
import { SDBattle } from '../../../data/server/SDBattle';
import { BattleDatabase } from '../../../data/struct/BattleDatabase';
import { BattleReport } from '../../../data/struct/BattleReport';


export default function (app: Application) {
    return new ServerBattleRemote(app);
}


// UserRpc的命名空间自动合并
declare global {
    interface UserRpc {
        battle: {
            // 一次性定义一个类自动合并到UserRpc中
            ServerBattleRemote: RemoterClass<FrontendOrBackendSession, ServerBattleRemote>;
        };
    }
}


/**
 * 服务端战斗
 */
export class ServerBattleRemote {

    constructor(private app: Application) {

        const serverType = app.getServerType();
        if (serverType !== 'battle') {
            return;
        }

        /**上次循环开始时间 */
        // let lastLoopStartTime = ITimer.getServerTime();

        // const update = async () => {

        //     let delay = 10;

        //     try {
        //         const nowTime = ITimer.getServerTime();
        //         const dt = nowTime - lastLoopStartTime;
        //         lastLoopStartTime = nowTime;

        //         BattleManager.loop(dt);

        //         //任务繁忙处理不过来
        //         const useTime = ITimer.getServerTime() - nowTime;
        //         delay = Math.max(3, BATTLE_LOGIC_DURACTION - useTime + 1);
        //     }
        //     finally {
        //         //启动下一次循环
        //         setTimeout(async () => {
        //             await update();
        //         }, delay);
        //     }
        // };

        // update();
    }


    /**
     * 新战斗id
     * @returns 
     */
    public async newBattleId() {
        const battleId = await this.app.rpc.data.RedisUtils.incID(null, 0, E_GameConfig.INC_ID_BATTLE);
        return battleId;
    }


    /**
     * 添加战斗
     * @param msg 
     * @returns 
     */
    public async addBattle(
        msg: any
    ) {
        //获取战斗的唯一性ID
        const battleId = await this.newBattleId();
        const report = BattleReport.create(msg);
        report.battleId = battleId;

        const battle = new Battle(report);
        BattleManager.addBattle(battle);

        //统计初始值
        const initv = SDBattle.getBattleInitValue(battle);
        const v = initv.stringify(true);
        initv.destroy();

        return [battleId, v];
    }


    /**
     * 移除战斗
     * @param battleId 
     * @returns 
     */
    public async removeBattle(battleId: number): Promise<number> {
        const battle = BattleManager.removeBattle(battleId);
        if (battle) {
            battle.destroy();
        }
        return 0;
    }


    /**
     * 保存战斗
     * @param battleId 
     * @returns 
     */
    public async saveBattle(battleId: number) {
        const battle = BattleManager.getBattle(battleId);
        if (battle) {
            const bdb = BattleDatabase.create();
            bdb.report.parse(battle.report.stringify(true));
            bdb.record.parse(battle.record.stringify(true));

            const info = DBInfo.create();
            info.init(E_DBType.Battle, battleId, 0, bdb.stringify(true));
            await DBUtils.save(this.app, null, info);

            bdb.destroy();
        }

        return 0;
    }


    /**
    * 获取战斗
    * @param battleId 
    * @returns 
    */
    public async getBattle(battleId: number) {
        const battle = BattleManager.getBattle(battleId);
        if (battle) {
            const bv = battle.report.info.stringify(true);
            return [bv, battle.getAttribute()];
        }
        return null;
    }


    /**
     * 获取战斗记录
     * @param battleId 
     */
    public async getBattleRecord(battleId: number) {
        const battle = BattleManager.getBattle(battleId);
        if (battle) {
            const bdb = BattleDatabase.create();
            bdb.report.parse(battle.report.stringify(true));
            bdb.record.parse(battle.record.stringify(true));

            const r = bdb.stringify(true)
            bdb.destroy();
            return r;
        }
        else {
            const info = DBInfo.create();
            info.init(E_DBType.Battle, battleId);
            await DBUtils.load(this.app, null, info);

            const r = info.dbJsonData;
            info.destroy();

            return r;
        }
    }
}