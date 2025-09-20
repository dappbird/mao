import { HashMap } from "../app/api/struct/HashMap";
import { ITimer } from "../app/api/timer/ITimer";
import { E_BattleReportType } from "../app/data/defs/battle/E_BattleReportType";
import { E_RegisterType } from "../app/data/defs/proto/E_RegisterType";
import { E_BattleAttr } from "../app/data/defs/server_fight/E_BattleAttr";
import { E_Camp } from "../app/data/defs/server_fight/E_Camp";
import { BattleReport } from "../app/data/struct/BattleReport";
import { Player } from "../app/data/struct/Player";
import { RoleList } from "../app/data/struct/RoleList";
import { ProtoNotify } from "../app/proto/ProtoNotify";



const createPinus = require('../../pinus/pinus-jsclient-websocket');

/**链接端口 */
const CONN_PORT = 3020;

// const host = "42.192.84.224";       //测试服
// const host = "120.26.68.58";     //正式服
// const host = "192.168.224.1";
// const host = "192.168.11.96";
const host = "127.0.0.1";


/**机器人前缀 */
const ROBORT_PREV = '811f3';


/**每次数量 */
const EACH_LOGIN = 200;
/**战斗请求间隔 */
const DURACTION = 1000;


/**机器人开始id */
let startId = 0;
/**机器人数量 */
let robotCount = 520;


/**时间log的值 */
const TIME_LOG_KEY = [
    'lock',
    'unlock',
    'load',
    'save',
    'parse',
    'stringify',
    'process',
    'snapshotUpdate',
    'compare',
];



export abstract class Main {

    /**玩家表 */
    private static playerMap = new HashMap<number, Player>();
    /**机器id表 <robotId; userId, pinus, playerId>*/
    private static robotUserIdMap = new HashMap<number, [number, pinus, number]>();
    /**玩家已登录表 */
    private static playerLoginMap = new HashMap<number, boolean>();
    /**下次发送战报的时间 */
    private static nextReqReportTimeMap = new HashMap<number, number>();
    /**上次战斗成功的时间 */
    private static lastFightSuccessTimeMap = new HashMap<number, number>();

    /**当前序号 */
    private static robotIndex = 0;
    /**已经开始测试 */
    private static testStarted = false;


    public static init(): void {
        this.initEach();
    }


    /**
     * 每次登录数
     */
    private static initEach(): void {
        console.log('第 ' + this.robotIndex + ' 个开始登录');
        for (let i = 0; i < EACH_LOGIN && this.robotIndex < robotCount; i++) {
            this.robotIndex++;
            this.createRobot(this.robotIndex);
        }
    }


    /**
     * 检测开始
     * @returns 
     */
    private static async checkStart() {

        const ks = this.robotUserIdMap.getKeys();
        if (this.robotIndex < robotCount) {
            if (ks.length % EACH_LOGIN === 0 && ks.length === this.robotIndex) {
                this.initEach();
            }
            return;
        }

        if (ks.length < robotCount) {
            return;
        }

        if (this.testStarted) {
            return;
        }

        this.testStarted = true;

        console.log('全部登录完毕，开始测试。。。。。。');

        const vs = this.robotUserIdMap.getValues();

        for (let i = 0; i < ks.length; i++) {
            this.startGame(vs[i][1], vs[i][2], ks[i]);
            await this.sleep(10);
            // this.getRoleList(vs[i][1], vs[i][0], ks[i]);
        }
    }

    /**
     * 睡眠
     * @param ms 
     * @returns 
     */
    public static async sleep(ms: number) {
        return new Promise((resolve) => {
            setTimeout(resolve, ms);
        });
    }


    /**
     * 创建一个机器人
     */
    private static createRobot(robotId: number): void {

        let player = Player.create();

        this.playerMap.put(robotId, player);

        //重新链接
        const reconnect = () => {

            const robotPinus: pinus = createPinus();
            const disconnect = () => {
                robotPinus.disconnect();
                this.playerLoginMap.put(robotId, false);
                console.error('掉线了：' + robotId);
                reconnect();
            };

            robotPinus.on("close", disconnect);
            robotPinus.on('heartbeat timeout', disconnect);
            robotPinus.on('io-error', disconnect);

            robotPinus.init(
                {
                    host: host,
                    port: CONN_PORT + robotId % 6,
                    log: true
                },
                () => {
                    robotPinus.on('onPlayerNotify', onPlayerNotify);
                    robotPinus.on('onPlayerChat', onPlayerChat);

                    setTimeout(() => {
                        this.login(robotPinus, robotId);
                    }, 1);
                }
            );
        }

        const onPlayerChat = (msg: any) => {
            ProtoNotify.processChat(msg);
        };

        const onPlayerNotify = (msg: any) => {
            ProtoNotify.process(msg.t, msg.msg, this.playerMap.get(robotId));
        };

        //
        reconnect();
    }


    /**
     * 登录
     * @param robotPinus 
     * @param robotId 
     */
    private static login(robotPinus: pinus, robotId: number): void {

        // console.log('链接成功，开始登录');

        const account = 'trobot' + ROBORT_PREV + robotId + 't';
        const password = 'rb123465';

        robotPinus.request(
            'connector.entryHandler.login',
            {
                account: account,
                password: password,
                channel: '',
                register: E_RegisterType.LoginOrReg
            },
            (msg: any) => {
                if (msg.c === 0) {
                    const userId = msg.m;
                    this.getRoleList(robotPinus, userId, robotId);
                }
                else {
                    console.error('登录失败 id = ' + robotId + ', code = ' + msg.c);
                }
            }
        );
    }



    /**
     * 获取角色列表
     * @param robotPinus 
     * @param userId 
     * @param robotId 
     */
    private static getRoleList(
        robotPinus: pinus,
        userId: number,
        robotId: number
    ): void {

        robotPinus.request(
            'connector.entryHandler.roleList',
            {
                user_id: userId
            },
            (msg: any) => {
                if (msg.c === 0) {
                    const roleListStr: string = msg.m[0];
                    const servers: string[] = msg.m[1];
                    const roleList = RoleList.create(roleListStr);

                    const serverId = 1;
                    const list = roleList.getRoleList();
                    const nickname = 'tai羊大' + ROBORT_PREV + robotId;

                    if (list && list.length > 0) {
                        //TODO 找服务器，目前同一台
                        this.loginGame(robotPinus, list[0].playerId, nickname, userId, robotId);
                    }
                    else {
                        this.createRole(robotPinus, userId, serverId, nickname, robotId);
                    }
                }
                else {
                    console.error('获取角色列表失败 id = ' + robotId + ', code = ' + msg.c);
                }
            }
        );
    }


    /**
     * 创建角色
     * @param robotPinus 
     * @param userId 
     * @param serverId 
     * @param nickname 
     * @param robotId 
     */
    private static createRole(
        robotPinus: pinus,
        userId: number,
        serverId: number,
        nickname: string,
        robotId: number
    ): void {

        robotPinus.request(
            'connector.entryHandler.createRole',
            {
                user_id: userId,
                server_id: serverId,
                nick_name: nickname
            },
            (msg: any) => {
                if (0 === msg.c) {
                    const playerId = msg.m[0];
                    const nickname = msg.m[1];
                    this.loginGame(robotPinus, playerId, nickname, userId, robotId);
                }
                else {
                    console.error('创建角色失败 id = ' + robotId + ', code = ' + msg.c + ' ::: ' + msg.m);
                }
            }
        );
    }


    /**
     * 登录游戏
     * @param robotPinus 
     * @param playerId 
     * @param nickname 
     * @param userId 
     */
    private static loginGame(
        robotPinus: pinus,
        playerId: number,
        nickname: string,
        userId: number,
        robotId: number
    ): void {

        robotPinus.request(
            'connector.entryHandler.loginGame',
            {
                player_id: playerId,
                nick_name: nickname,
                user_id: userId
            },
            (msg: any) => {
                if (0 === msg.c) {
                    const pmsg: string = msg.m;
                    const player = Player.create(pmsg);
                    this.playerMap.put(robotId, player);
                    this.playerLoginMap.put(robotId, true);
                    this.robotUserIdMap.put(robotId, [userId, robotPinus, playerId]);
                    this.checkStart();
                }
                else {
                    console.error('游戏登录失败 ' + nickname + ', code = ' + msg.c);
                    setTimeout(() => {
                        this.loginGame(robotPinus, playerId, nickname, userId, robotId);
                    }, 100);
                }
            }
        );
    }


    /**
     * 更新角色数据监听
     * @param msg 
     */
    private static updatePlayerDataListener(player: Player, msg: any): void {
        if (player && msg && msg.c === 0 && msg.uuu && msg.uuu.length > 0) {
            player.processUpdate(msg.uuu);
        }
    }


    /**
     * 开始游戏
     * @param robotPinus 
     * @param playerId 
     * @param robotId 
     */
    private static startGame(
        robotPinus: pinus,
        playerId: number,
        robotId: number
    ): void {

        if (this.playerLoginMap.get(robotId)) {
            this.nextReqReportTimeMap.put(robotId, Date.now() + DURACTION);
            this.reqBattleReport(robotPinus, robotId, playerId, E_BattleReportType.MainStage);
        }
    }


    /**
     * 请求战报
     * @param robotPinus 
     * @param robotId 
     * @param playerId 
     * @param reportType 
     * @param enemyType 
     * @param enemyId 
     * @param replayId 
     * @param runInClient 
     */
    public static reqBattleReport(
        robotPinus: pinus,
        robotId: number,
        playerId: number,
        reportType: E_BattleReportType,
        enemyType = 0,
        enemyId = 0,
        replayId = 0,
        runInClient = true
    ): void {

        const reqTime = ITimer.getServerTime();

        robotPinus.request(
            'battle.ServerBattleHandler.report',
            {
                reportType: reportType,
                enemy_type: enemyType,
                enemy_id: enemyId,
                replay_id: replayId,
                run_in_client: runInClient ? 1 : 0
            },
            (msg: any) => {
                if (msg.c === 0) {
                    const reportType: number = msg.reportType;
                    const battleId: number = msg.battle_id;
                    const report = BattleReport.create().parse(msg.report);
                    report.battleId = battleId;

                    // if (robotId === ROBOT_COUNT) {
                    //     console.log('请求战报成功 id = ' + robotId + ', battleId = ' + battleId);
                    //     this.printUseTime(msg);
                    // }

                    //
                    //拿到就去验证
                    {
                        const attrs = [];
                        attrs[E_BattleAttr.BattleID] = battleId;
                        attrs[E_BattleAttr.WinCamp] = Math.random() < 0.1 ? E_Camp.Right : E_Camp.Left;     //10%的概率失败
                        attrs[E_BattleAttr.LeftPlayerId] = playerId;
                        attrs[E_BattleAttr.REPORT_TYPE] = reportType;
                        attrs[E_BattleAttr.PassTime] = 200;
                        attrs[E_BattleAttr.MonsterHurtCount] = ITimer.getServerTime() % 360;
                        this.reqBattleVerify(robotPinus, robotId, playerId, battleId, report.stringify(true), attrs, reqTime);
                    }
                }
                else {
                    console.error('请求战报失败 id = ' + robotId + ', code = ' + JSON.stringify(msg));

                    setTimeout(() => {
                        this.startGame(robotPinus, playerId, robotId);
                    }, 20);
                }
            }
        );
    }


    /**
     * 战斗演算
     * @param robotPinus 
     * @param robotId 
     * @param playerId 
     * @param battleId 
     * @param report 
     * @param attrs 
     */
    private static reqBattleVerify(
        robotPinus: pinus,
        robotId: number,
        playerId: number,
        battleId: number,
        report: string,
        attrs: number[],
        reqReportTime: number
    ): void {

        const param: any = { battle_id: battleId };
        param.battle_attrs = attrs;
        param.report = report;
        // param.record = battle.record.stringify(true);
        param.run_in_client = 1;

        const reqTime = ITimer.getServerTime();

        robotPinus.request(
            'battle.ServerBattleHandler.verify',
            param,
            (msg: any) => {

                const nowTime = ITimer.getServerTime();

                if (msg.c === 0) {
                    // console.log('战斗成功 id = ' + robotId + ', battleId = ' + battleId);
                    // this.updatePlayerDataListener(this.playerMap.get(robotId), msg);
                    //验证成功了
                    if (robotId - startId === robotCount) {
                        const lt = this.lastFightSuccessTimeMap.get(robotId) || 0;
                        let cv = (lt > 0 ? (nowTime - lt) : nowTime) + '  战斗成功 id = ' + robotId;
                        cv += ', battleId = ' + battleId;
                        cv += ',  report = ' + (nowTime - reqReportTime);
                        cv += ',  reqTime = ' + (nowTime - reqTime);
                        cv += ',  delay = ' + (nowTime - reqTime - this.getUseTimeCount(msg));
                        console.log((cv));
                        this.printUseTime(msg);
                    }
                    this.lastFightSuccessTimeMap.put(robotId, nowTime);
                }
                else {
                    console.error('验证战斗失败 id = ' + robotId + ', code = ' + JSON.stringify(msg));
                    this.lastFightSuccessTimeMap.remove(robotId);
                }

                //进入下一局
                {
                    const next = this.nextReqReportTimeMap.get(robotId);
                    if (nowTime >= next) {
                        this.startGame(robotPinus, playerId, robotId);
                    }
                    else {
                        setTimeout(() => {
                            this.startGame(robotPinus, playerId, robotId);
                        }, next - nowTime - 8);
                    }
                }
            }
        );
    }


    /**
     * 打印时间
     * @param msg 
     * @returns 
     */
    private static printUseTime(msg: any): number {
        if (!msg.useTime) {
            return 0;
        }
        const ut = msg.useTime;
        let t = 0;
        for (let i = 0, len = TIME_LOG_KEY.length; i < len; i++) {
            const key = TIME_LOG_KEY[i];
            console.log('\t' + key + ': ' + (ut[key] || 0));
            t += ut[key] || 0;
        }

        const vs = this.playerLoginMap.getValues();
        let count = 0;
        for (let i = vs.length - 1; i >= 0; i--) {
            if (vs[i]) {
                count++;
            }
        }

        console.log('\tall: \t\t' + t + '\t\t' + (count));
        console.log('');

        return count;
    }


    /**
     * 花费的总时间
     * @param msg 
     * @returns 
     */
    private static getUseTimeCount(msg: any): number {
        const ut = msg.useTime;
        if (!ut) {
            return 0;
        }
        let t = 0;
        for (let i = 0, len = TIME_LOG_KEY.length; i < len; i++) {
            const key = TIME_LOG_KEY[i];
            t += ut[key] || 0;
        }
        return t;
    }
}

//解析参数
const myArgs = process.argv.slice(2);
console.log(myArgs);

startId = myArgs.length > 0 ? parseInt(myArgs[0]) : startId;
robotCount = myArgs.length > 1 ? parseInt(myArgs[1]) : robotCount;

Main.init();