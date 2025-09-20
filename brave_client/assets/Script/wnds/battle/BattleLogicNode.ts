import { IAsync } from "../../api/event/IAsync";
import { Loader } from "../../api/io/Loader";
import { Spine } from "../../api/nodes/Spine";
import { NodeUtils } from "../../api/nodes/utils/NodeUtils";
import { WndMgr } from "../../api/nodes/wnd/WndMgr";
import { ITimer } from "../../api/timer/ITimer";
import { Battle } from "../../battle/Battle";
import { BattleManager } from "../../battle/BattleManager";
import { E_BattleReportType } from "../../data/defs/battle/E_BattleReportType";
import { E_BattleVerifyError } from "../../data/defs/battle/E_BattleVerifyError";
import { E_TimeConfig } from "../../data/defs/com/E_TimeConfig";
import { E_ActorType } from "../../data/defs/server_fight/E_ActorType";
import { E_BattleAttr } from "../../data/defs/server_fight/E_BattleAttr";
import { E_Camp } from "../../data/defs/server_fight/E_Camp";
import { MyServer } from "../../data/MyServer";
import { SDBattle } from "../../data/server/SDBattle";
import { BattleInitValue } from "../../data/struct/BattleInitValue";
import { BattleRecords } from "../../data/struct/BattleRecords";
import { BattleReport } from "../../data/struct/BattleReport";
import { E_AsyncEvent } from "../../game/E_AsyncEvent";
import { E_Proto } from "../../proto/E_Proto";
import { Proto } from "../../proto/Proto";
import { ProtoUtils } from "../../proto/ProtoUtils";
import { SuspendTip } from "../com/SuspendTip";
import { BattleCommand } from "./BattleCommand";
import { BattleLayer } from "./BattleLayer";
import { BATTLE_MAP_MOVE_SPEED } from "./BattleMap";
import { ClientActor } from "./data/ClientActor";
import { ClientBattleData, E_ClientBattleDataAttr } from "./data/ClientBattleData";
import { E_BattleStatus } from "./E_BattleStatus";



/**战斗-逻辑层 */
export class BattleLogicNode extends cc.Node {

    /**战报请求完毕 */
    public static readonly BATTLE_REPORT_LOADED_EVENT_NAME = 'BATTLE_REPORT_LOADED';
    /**战斗验证完毕 */
    public static readonly BATTLE_VERFIY_COMPLETE_EVENT_NAME = 'BATTLE_VERFIY_COMPLETE';
    /**角色中心的位移 */
    public static readonly ACTOR_DISTANCE = 128;
    /**执行中的战斗逻辑 */
    public static running: BattleLogicNode = null;
    /**特殊战斗列表 */
    private static readonly reportList: BattleLogicNode[] = [];


    /**请求战报类型 */
    public reportType = E_BattleReportType.MainStage;
    /**指定的敌人类型 */
    public enemyType: number = 0;
    /**指定的敌人id */
    public enemyId: number = 0;
    /**重放id */
    public replayBattleId: number = 0;

    /**请求战报最大重试次数 <= 0-无限*/
    public reportRetryMaxTime = 5;
    /**请求战报验证最大重试次数 */
    public verifyRetryMaxTime = 5;


    /**状态 */
    public status = E_BattleStatus.EnumCount;
    /**右侧位置 */
    public rightActorPosX = 0;

    /**战斗表现层 */
    public battleLayer: BattleLayer = null;

    /**战斗逻辑 */
    public curBattle: ClientBattleData = null;
    /**新战报战斗 */
    public nextBattle: ClientBattleData = null;
    /**新战报角色 */
    public mainStageActor: ClientActor = null;

    /**请求战报中 */
    protected reqReportSending = false;
    /**上次请求时间 */
    protected reqReportLastTime = 0;
    /**重试时间 */
    protected reqReportRetryTime = 0;

    /**验证完成 */
    protected verifyComplete = false;
    /**请求验证中 */
    protected reqVerifySending = false;
    /**上次请求验证时间 */
    protected reqVerifyLastTime = 0;
    /**重试时间 */
    protected reqVerifyRetryTime = 0;

    /**加载中的资源数量 */
    protected resLoadingCount = 0;
    /**行走时间 */
    protected moveToFightTime = 0;
    /**右侧最大位移 */
    protected rightMaxPosX = 0;

    /**战斗结束 */
    protected battleComplete = false;
    /**战斗胜利 */
    public battleWin = false;


    public constructor(reportType: E_BattleReportType) {
        super();
        this.reportType = reportType;
        BattleLogicNode.reportList.push(this);

        this.width = WndMgr.getScreenWidth();
        this.height = WndMgr.getScreenHeight();
        NodeUtils.addDefaultWidget(this);

        this.battleLayer = new BattleLayer(this);
        this.battleLayer.zIndex = 1;
        this.addChild(this.battleLayer);

        //开始战斗
        ITimer.frameLoop(1, this, this.frameUpdate);
        this.initReqReport();
    }



    /**释放 */
    public destroy(): boolean {
        //删除战斗
        {
            const list = BattleLogicNode.reportList;
            const idx = list.indexOf(this);
            if (idx >= 0) {
                list.splice(idx, 1);
            }
        }
        return super.destroy();
    }


    /**
     * 帧更新
     */
    public frameUpdate(): void {
        //不在最上层就不播放
        {
            const list = BattleLogicNode.reportList;
            if (this !== list[list.length - 1]) {
                return;
            }
        }

        const oldLogic = BattleLogicNode.running;
        BattleLogicNode.running = this;

        switch (this.status) {
            case E_BattleStatus.ReqReport:
                this.updateReqReport();
                break;

            case E_BattleStatus.LoadRes:
                this.updateLoadingRes();
                break;

            case E_BattleStatus.MoveToFight:
                this.updateMoveToFight();
                break;

            case E_BattleStatus.Fighting:
                this.updateFighting();
                break;

            case E_BattleStatus.Verify:
                this.updateVerify();
                break;

            default:
                break;
        }

        BattleLogicNode.running = oldLogic;
    }


    /**
    * 验证-初始化
    */
    protected initVerify(): void {
        this.status = E_BattleStatus.Verify;
        this.reqVerifySending = true;
        this.verifyComplete = false;

        if (this.battleLayer) {
            this.battleLayer.clearBuffIcon();
        }

        if (this.replayBattleId > 0) {
            this.reqVerifySending = false;
            this.verifyComplete = true;
            IAsync.dispatch(BattleLogicNode.BATTLE_VERFIY_COMPLETE_EVENT_NAME, this);
            return;
        }

        //其他的在请求中，等待
        if (ProtoUtils.isInReqing(E_Proto.BattleVerify)) {
            return;
        }

        const report = this.curBattle.db.report;
        const info = report.info;
        const battle = report.runInClient ? BattleManager.getBattle(report.battleId) : null;

        IAsync.on(Proto.reqBattleVerify(report.battleId, battle), this, (code: number, key: string, drop: string, arenaData: any) => {
            if (0 < code) {
                switch (code) {
                    case E_BattleVerifyError.WorldBossRankResetTimeEnd:
                        SuspendTip.add('不在世界boss挑战时间内');
                        break;

                    case E_BattleVerifyError.VerifyFaild:
                        SuspendTip.add('战报验证失败，请务修改战斗数据！');
                        break;

                    default:
                        console.error('战报验证失败, code = ' + code);
                        break;
                }
            }

            this.reqVerifySending = false;
            this.reqVerifyLastTime = ITimer.getServerTime();

            if (code !== ProtoUtils.PROTO_TIMEOUT_MSG_CODE) {
                this.reqVerifyRetryTime = 0;
                this.verifyComplete = true;
            }

            //有结果了
            if (this.verifyComplete
                || (this.verifyRetryMaxTime > 0 && this.reqVerifyRetryTime >= this.verifyRetryMaxTime)) {
                const success = code !== ProtoUtils.PROTO_TIMEOUT_MSG_CODE;
                const isBoss = info.isBoss;
                IAsync.dispatch(BattleLogicNode.BATTLE_VERFIY_COMPLETE_EVENT_NAME, this, success, code, drop, this.battleWin, isBoss, arenaData);
            }

            return true;
        });
    }


    /**
    * 验证-更新
    */
    protected updateVerify(): void {
        //请求中
        if (this.reqVerifySending) {
            if (!ProtoUtils.isInReqing(E_Proto.BattleVerify)) {
                this.initVerify();
            }
            return;
        }

        if (!this.verifyComplete) {
            if (this.reqVerifyRetryTime <= this.verifyRetryMaxTime
                || this.verifyRetryMaxTime <= 0) {
                const pass = ITimer.getClientTime() - this.reqVerifyLastTime;
                const delay = Math.min(E_TimeConfig.Second * 3, 300 * this.reqVerifyRetryTime);
                if (pass >= delay) {
                    this.reqVerifyRetryTime++;
                    this.initVerify();
                }
            }
            return;
        }

        if (this.battleWin) {
            this.initReqReport();
        }
    }


    /**
    * 战斗-初始化
    */
    protected initFighting(): void {
        this.status = E_BattleStatus.Fighting;
        this.battleComplete = false;
        this.battleWin = false;

        IAsync.on(IAsync.getEventId(E_AsyncEvent.BattleNodeFightComplete), this, (win: boolean) => {
            this.battleComplete = true;
            if (this.reportType === E_BattleReportType.WorldBoss) {
                win = true;
            }
            this.battleWin = win;
            return true;
        });

        IAsync.off(Proto.getEventID(E_Proto.BattlePullRecord), this, this.onPullBattleRecord);
        IAsync.on(Proto.getEventID(E_Proto.BattlePullRecord), this, this.onPullBattleRecord);
    }


    /**
     * 拉取到战斗数据
     */
    protected onPullBattleRecord(code: number, battleId: number, record: BattleRecords): void {
        if (code !== 0
            || !record
            || !this.curBattle
            || battleId !== this.curBattle.db.report.battleId) {
            return;
        }

        const myRecord = this.curBattle.db.record;
        const ks = record.getFrameKeys();
        const vs = record.getFrameValues();

        for (let i = 0, len = ks.length; i < len; i++) {
            const old = myRecord.putFrame(ks[i], vs[i]);
            if (old) {
                old.destroy();
            }
        }

        record.clearFrameMap();
        record.destroy();
    }


    /**
    * 战斗-更新
    */
    protected updateFighting(): void {

        if (this.battleComplete) {
            IAsync.off(Proto.getEventID(E_Proto.BattlePullRecord), this, this.onPullBattleRecord);
            this.initVerify();
            return;
        }

        const advanceTime = 100;

        //根据当前时间，要求服务端提前
        const myAttrs = this.curBattle.attrs;
        const report = this.curBattle.db.report;
        const record = this.curBattle.db.record;
        const speed = myAttrs[E_ClientBattleDataAttr.PlaySpeed];
        const speedAdvanceTime = speed * advanceTime;

        const dt = ITimer.getDt() * speed;
        myAttrs[E_ClientBattleDataAttr.PassTime] += dt;

        //数据快播放完，开始拉取
        {
            const ks = record.getFrameKeys();
            const recordMaxTime = ks.length > 0 ? (ks[ks.length - 1] + 1) : 0;
            const endTime = myAttrs[E_ClientBattleDataAttr.PassTime] + speedAdvanceTime;

            if (endTime >= recordMaxTime) {
                if (ProtoUtils.isIdle()) {
                    if (report.runInClient) {
                        if (this.replayBattleId > 0) {
                            this.initVerify();
                            return;
                            // console.error('战斗回放不应该出现需要抓取数据');
                        }
                        else {
                            const battle = BattleManager.getBattle(report.battleId);
                            if (!battle) {
                                console.error(`can not find battle: id = ${report.battleId}`);
                            }
                            else {
                                const startIdx = ks.length;
                                const generateTime = endTime - battle.passTime;
                                battle.update(generateTime, 16);

                                //产生数据
                                const sks = battle.record.getFrameKeys();
                                if (sks.length > startIdx) {
                                    const svs = battle.record.getFrameValues();
                                    const record = BattleRecords.create();
                                    for (let i = startIdx, len = sks.length; i < len; i++) {
                                        record.putFrame(sks[i], svs[i].clone());
                                    }

                                    //模拟收到
                                    const eid = Proto.getEventID(E_Proto.BattlePullRecord);
                                    IAsync.dispatch(eid, 0, report.battleId, record, battle.passTime);
                                }
                                else if (generateTime > E_TimeConfig.Second * 3) {
                                    //战斗已经结束
                                    if (battle.complete) {
                                        console.log('通过判定属性结束的战斗......');
                                        const win = myAttrs[E_BattleAttr.WinCamp] === E_Camp.Left;
                                        IAsync.dispatch(IAsync.getEventId(E_AsyncEvent.BattleNodeFightComplete), win);
                                        return;
                                    }
                                }
                            }
                        }
                    }
                    else {
                        Proto.reqBattlePullRecord(report.battleId, recordMaxTime, endTime);
                    }
                }
            }
        }

        //开始播放
        BattleCommand.process(this.curBattle, dt);
    }


    /**
     * 靠近-初始化
     */
    protected initMoveToFight(): void {
        this.status = E_BattleStatus.MoveToFight;
        this.moveToFightTime = 0;
        this.rightMaxPosX = WndMgr.getScreenWidth() / 2 + 360;
        this.rightActorPosX = this.rightMaxPosX;
    }


    /**
    * 靠近-更新
    */
    protected updateMoveToFight(): void {
        const dt = ITimer.getDt();
        this.moveToFightTime += dt;

        //位移
        const speed = BATTLE_MAP_MOVE_SPEED;
        this.rightActorPosX = this.rightMaxPosX - speed * this.moveToFightTime;
        if (this.rightActorPosX > BattleLogicNode.ACTOR_DISTANCE) {
            return;
        }

        this.rightActorPosX = BattleLogicNode.ACTOR_DISTANCE;
        this.initFighting();
    }


    /**
    * 资源载入-初始化
    */
    protected initLoadingRes(): void {
        this.status = E_BattleStatus.LoadRes;
        const resLoaded = () => {
            this.resLoadingCount--;
        };

        this.resLoadingCount = 0;

        //血条蓝条
        this.resLoadingCount++;
        Loader.loadRes('prefabs/main/battle_actor_info', cc.Prefab, resLoaded);
        this.resLoadingCount++;
        Loader.loadRes('prefabs/main/battle_actorBuff_info', cc.Prefab, resLoaded);

        //角色
        const urls = BattleLayer.getSpineUrls(this.nextBattle);
        this.resLoadingCount += urls.length;
        for (let i = 0, len = urls.length; i < len; i++) {
            Spine.preload(urls[i], this, resLoaded);
        }

        //地图
        if (this.battleLayer) {
            this.battleLayer.resetBattleMap();
        }
    }


    /**
     * 更新资源请求
     */
    protected updateLoadingRes(): void {

        //资源载入中
        if (this.resLoadingCount > 0) {
            return;
        }

        //战斗数据
        if (this.curBattle) {
            this.curBattle.destroy();
        }
        this.curBattle = this.nextBattle;
        this.nextBattle = null;

        //初始化角色
        {

            const report = this.curBattle.db.report;
            const cks = report.getCampKeys();
            const cvs = report.getCampValues();
            let actorCount = 0;

            this.mainStageActor = null;

            for (let i = 0, len = cks.length; i < len; i++) {
                const camp = cks[i];
                const roleList = cvs[i].getRoleValues();

                for (let j = 0, kl = roleList.length; j < kl; j++, actorCount++) {
                    const actorId = actorCount + 1;     //需要和服务端的生成顺序一致
                    const ba = new ClientActor(actorId, camp, roleList[j]);
                    ba.initv(this.curBattle.initv.getInit(actorId));
                    this.curBattle.actorMap.put(actorId, ba);

                    //主角
                    if (!this.mainStageActor) {
                        const ra = roleList[j].actor;
                        if (ra.actorType === E_ActorType.Player) {
                            const myPlayerId = MyServer.sdPlayer.playerId;
                            if (ra.configId === myPlayerId) {
                                this.mainStageActor = ba;
                            }
                        }
                    }
                }
            }

            //看别人的，就默认左边的是主角
            if (!this.mainStageActor) {
                this.mainStageActor = this.curBattle.actorMap.get(0);
            }
        }

        //战斗角色
        if (this.reportType === E_BattleReportType.MainStage
            || this.reportType === E_BattleReportType.RandomEvent) {
            if (MyServer.battleMainStageActor) {
                MyServer.battleMainStageActor.destroy();
            }
            MyServer.battleMainStageActor = this.mainStageActor;
        }

        //成功
        IAsync.dispatch(IAsync.getEventId(E_AsyncEvent.BattleResLoadComplete), this, this.curBattle);

        //开始战斗
        this.initMoveToFight();
    }


    /**
     * 请求-初始化
     */
    public initReqReport(): void {
        this.status = E_BattleStatus.ReqReport;
        this.reqReportSending = true;
        this.rightActorPosX = this.rightMaxPosX;

        //等待参数
        {
            if (this.reportType === E_BattleReportType.Arena) {
                if (this.enemyId === 0) {
                    return;
                }
            }
            if (this.reportType === E_BattleReportType.Replay) {
                if (this.replayBattleId === 0) {
                    return;
                }
            }
        }

        //其他的在请求中，等待
        if (ProtoUtils.isInReqing(E_Proto.BattleReport)) {
            return;
        }

        //请求指定类型的战报
        IAsync.on(
            Proto.reqBattleReport(this.reportType, this.enemyType, this.enemyId, this.replayBattleId),
            this,
            (code: number, reportType: number, report: BattleReport, record: string, initv: BattleInitValue) => {

                if (code === 0) {
                    if (reportType !== this.reportType) {
                        if (this.reportType === E_BattleReportType.Replay) {
                            this.reportType = reportType;           //回放收到数据就改成制定类型
                        }
                        else if (this.reportType !== E_BattleReportType.MainStage
                            || (reportType !== E_BattleReportType.MainStage && reportType !== E_BattleReportType.RandomEvent)) {
                            return;     //不是自己类型的
                        }
                    }
                }

                this.reqReportSending = false;
                this.reqReportLastTime = ITimer.getServerTime();

                if (this.nextBattle) {
                    this.nextBattle.destroy();
                    this.nextBattle = null;
                    console.log('req double battle report at same time.');
                }

                if (code === 0 && report) {
                    const battle = new ClientBattleData();
                    battle.db.report.parse(report.stringify(true));
                    if (record) {
                        battle.db.record.parse(record);
                    }

                    if (report.runInClient) {
                        const serverBattle = new Battle(report.clone());
                        battle.initv = SDBattle.getBattleInitValue(serverBattle);
                        BattleManager.addBattle(serverBattle);
                    }
                    else {
                        battle.initv = initv;
                        initv = null;
                    }

                    this.nextBattle = battle;
                    this.reqReportRetryTime = 0;
                }

                //广播请求结果
                if (this.nextBattle
                    || (this.reportRetryMaxTime > 0 && this.reqReportRetryTime >= this.reportRetryMaxTime)) {
                    const success = code === 0 && this.nextBattle !== null;
                    IAsync.dispatch(BattleLogicNode.BATTLE_REPORT_LOADED_EVENT_NAME, this, success);
                }

                if (report) {
                    report.destroy();
                }
                if (initv) {
                    initv.destroy();
                }

                return true;
            }
        );
    }


    /**
     * 请求-更新
     */
    protected updateReqReport(): void {

        //请求中
        if (this.reqReportSending) {
            if (!ProtoUtils.isInReqing(E_Proto.BattleReport)) {
                this.initReqReport();
            }
            return;
        }

        //请求失败
        if (!this.nextBattle) {
            if (this.reqReportRetryTime <= this.reportRetryMaxTime
                || this.reportRetryMaxTime <= 0) {
                const pass = ITimer.getClientTime() - this.reqReportLastTime;
                const delay = Math.min(E_TimeConfig.Second * 3, 100 * this.reqReportRetryTime);
                if (pass >= delay) {
                    this.reqReportRetryTime++;
                    this.initReqReport();
                }
            }
            return;
        }

        //开始载入资源
        this.initLoadingRes();
    }
}
