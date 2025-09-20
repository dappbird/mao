import { IAsync } from "../api/event/IAsync";
import { HashMap } from "../api/struct/HashMap";
import { ITimer } from "../api/timer/ITimer";
import { E_TimeConfig } from "../data/defs/com/E_TimeConfig";
import { E_MsgCode } from "../data/defs/proto/E_MsgCode";
import { MyServer } from "../data/MyServer";
import { E_AsyncEvent } from "../game/E_AsyncEvent";
import { SuspendTip } from "../wnds/com/SuspendTip";
import { WndNetLoading } from "../wnds/com/WndNetLoading";
import { E_Proto } from "./E_Proto";
import { Proto } from "./Proto";
import { ProtoComTip } from "./ProtoComTip";


/**协议返回 */
export type ProtoCallBack = (code: number, msg: any, eventID: string) => boolean;


/**
 * 请求信息
 */
class ProtoInfo {
    ID: number;
    protoType: E_Proto;
    route: string;
    msg: any;
    time: number;
    listener: ProtoCallBack;

    /**已入池 */
    private inPool = false;


    private constructor() {
    }

    /**
     * 释放
     */
    public destroy(): void {
        this.time = 0;
        this.msg = null;
        this.listener = null;
        if (!this.inPool) {
            this.inPool = true;
            ProtoInfo.idleList.push(this);
        }
    }


    /**空闲参数 */
    private static idleList: ProtoInfo[] = [];

    /**
     * 创建一个
     */
    public static create(): ProtoInfo {
        const info = this.idleList.pop() || (new ProtoInfo());
        info.inPool = false;
        return info;
    }
}

/**时间log的值 */
const TIME_LOG_KEY = [
    'lock',
    'load',
    'parse',
    'process',
    'stringify',
    'compare',
    'save',
    'unlock',
];


/**
 * 协议工具
 */
export abstract class ProtoUtils {
    /**网络超时返回编码 */
    public static readonly PROTO_TIMEOUT_MSG_CODE = -999;
    /**超时时限 */
    private static readonly MSG_TIMEOUT = E_TimeConfig.Second * 5.2;
    /**显示loading时间 */
    private static readonly SHOW_LOADING_TIME = 618;
    /**网络转圈标志 */
    private static readonly PROTO_LOADING_FLAG = 'PROTO_LOADING_FLAG';
    /**网络超时返回 */
    private static readonly PROTO_TIMEOUT_MSG = { c: ProtoUtils.PROTO_TIMEOUT_MSG_CODE };


    /**自增id */
    protected static PROTO_INC_ID = 0;
    /**发送中的事件 */
    protected static reqProtoInfoList: ProtoInfo[] = [];
    /**协议返回 */
    protected static protoCallbackMap = new HashMap<string, Function>();

    /**超时数量 */
    private static timeoutCount = 0;
    /**上次发送时间 */
    private static lastSendLoadPlayerTime = 0;


    /**
     * 初始化
     */
    public static init(): void {
        ITimer.frameLoop(1, this, this.frameUpdate);
    }


    /**
     * 清空未发送信息
     */
    public static clear(): void {
        const list = this.reqProtoInfoList;
        for (let i = list.length - 1; i >= 0; i--) {
            //全部按超时处理
            const eventID = Proto.getEventID(list[i].protoType);
            this.processDefaultCode(list[i].protoType, eventID, this.PROTO_TIMEOUT_MSG);

            list[i].destroy();
        }
        list.length = 0;
        ITimer.clearAll(this);
        this.timeoutCount = 0;
    }


    /**
     * 没有发送中的请求
     * @returns 
     */
    public static isIdle(): boolean {
        const list = this.reqProtoInfoList;
        return list.length === 0;
    }


    /**
     * 请求中
     * @param protoType 
     * @returns 
     */
    public static isInReqing(protoType: E_Proto): boolean {
        const list = this.reqProtoInfoList;
        for (let i = list.length - 1; i >= 0; i--) {
            if (list[i].protoType === protoType) {
                return true;
            }
        }
        return false;
    }


    /**
     * 帧更新
     */
    private static frameUpdate(): void {
        const flag = this.PROTO_LOADING_FLAG;
        this.sendReq();

        if (0 === this.reqProtoInfoList.length) {
            WndNetLoading.removeShow(flag);
            //有过超时，更新数据
            if (this.timeoutCount > 0) {
                const nowTime = ITimer.getClientTime();
                if (nowTime - this.lastSendLoadPlayerTime >= E_TimeConfig.Second * 8) {
                    this.lastSendLoadPlayerTime = nowTime;
                    Proto.reqReloadPlayer();
                }
            }
            return;
        }

        //超时3次
        if (this.timeoutCount >= 2) {
            IAsync.dispatch(IAsync.getEventId(E_AsyncEvent.NetInactive));
            return;
        }

        const info = this.reqProtoInfoList[0];
        const pass = ITimer.getServerTime() - info.time;

        if (pass < this.SHOW_LOADING_TIME) {
            WndNetLoading.removeShow(flag);
        }
        else {
            let hide = true;
            for (let i = 0, len = this.reqProtoInfoList.length; i < len; i++) {
                if (!this.isNetLoadingHide(this.reqProtoInfoList[i].protoType)) {
                    hide = false;
                    break;
                }
            }
            if (hide) {
                WndNetLoading.removeShow(flag);
            }
            else {
                WndNetLoading.addShow(flag);
            }
        }

        const protoCallback = this.protoCallbackMap.get(info.route);
        if (!protoCallback) {
            return;
        }

        if (pass < this.MSG_TIMEOUT) {
            return;
        }

        //断线重连，超时久一点
        if (info.protoType === E_Proto.ReLogin) {
            if (pass < this.MSG_TIMEOUT * 4) {
                return;
            }
        }
        else if (info.protoType > E_Proto.LoginGame) {
            this.timeoutCount++;             //超时
        }

        protoCallback(this.PROTO_TIMEOUT_MSG);
    }


    /**
     * 获取信息
     * @param protoType 
     * @param autoRemove 
     * @returns 
     */
    protected static getProtoInfoByID(protoType: E_Proto, autoRemove = false): ProtoInfo {
        const list = this.reqProtoInfoList;
        for (let i = 0, len = list.length; i < len; i++) {
            const info = list[i];
            if (info.protoType === protoType) {
                if (autoRemove) {
                    list.splice(i, 1);
                }
                return info;
            }
        }
        return null;
    }


    /**
     * 请求
     * @param route 
     * @param msg 
     * @param cb 
     */
    public static request(type: E_Proto, route: string, msg: any, cb: ProtoCallBack): string {
        const eventID = Proto.getEventID(type);
        const info = ProtoInfo.create();

        info.ID = ++this.PROTO_INC_ID;
        info.protoType = type;
        info.route = route;
        info.msg = msg;
        info.listener = cb;
        info.time = 0;

        this.reqProtoInfoList.push(info);
        if (1 === this.reqProtoInfoList.length) {
            this.sendReq();
        }

        return eventID;
    }


    /**
     * 发送信息
     */
    private static sendReq(): void {
        if (0 === this.reqProtoInfoList.length) {
            return;     //没有待发信息
        }

        const info = this.reqProtoInfoList[0];
        if (info.time > 0) {
            return;     //已发信息还没收到
        }

        //回调函数
        let protoCallback = this.protoCallbackMap.get(info.route);
        if (!protoCallback) {
            protoCallback = this.createProtoCallback(info);
            this.protoCallbackMap.put(info.route, protoCallback);
        }

        //真正发送
        info.time = ITimer.getServerTime();
        try {
            pinus.request(info.route, info.msg, protoCallback);
        }
        catch (e) {
            cc.log('pinus request err. info = ' + e);
        }
    }


    /**
     * 创建接收函数
     * @param createInfo 
     * @returns 
     */
    private static createProtoCallback(createInfo: ProtoInfo): Function {
        const protoType = createInfo.protoType;
        const listener = createInfo.listener;
        const reasonableTime = 128;

        return (msg: any, reqId: number) => {
            //回收
            const info = this.getProtoInfoByID(protoType, true);
            let reqMsg = null;
            let allUseTime = 0;

            if (info) {
                reqMsg = info.msg;
                allUseTime = ITimer.getServerTime() - info.time;
                info.destroy();
            }

            if (allUseTime >= reasonableTime) {
                console.log('协议 ' + protoType + '. use time: ' + allUseTime);
                //用时信息
                if (msg.useTime) {
                    if (1 < 2) {
                        const ut = msg.useTime;
                        let t = 0;
                        for (let i = 0, len = TIME_LOG_KEY.length; i < len; i++) {
                            const key = TIME_LOG_KEY[i];
                            console.log('\t' + key + ': ' + (ut[key] || 0));
                            t += ut[key] || 0;
                        }
                        console.log('\tall: \t\t' + t + '\t\t' + (allUseTime - t));
                        console.log('');
                    }
                }
                else if (allUseTime >= this.MSG_TIMEOUT) {
                    console.error('链接超时：' + protoType);
                }
            }

            //超时，特殊处理，需要超时带返回的都需要在这边处理 ----------------------------------------------------
            if (msg === this.PROTO_TIMEOUT_MSG && reqMsg) {
                switch (protoType) {
                    case E_Proto.BattleReport:
                        msg = {
                            c: ProtoUtils.PROTO_TIMEOUT_MSG_CODE,
                            verify_key: reqMsg.verifyKey
                        };
                        break;

                    case E_Proto.BattleVerify:
                        msg = {
                            c: ProtoUtils.PROTO_TIMEOUT_MSG_CODE,
                            reportType: reqMsg.reportType
                        };
                        break;
                }
            }

            //默认处理
            const eventID = Proto.getEventID(protoType);
            if (this.processDefaultCode(protoType, eventID, msg)) {
                return;
            }

            //先更新
            MyServer.updatePlayerDataListener(msg);

            //自定义处理
            if (!listener || !listener.call(Proto, msg.c, msg, eventID)) {
                IAsync.dispatch(eventID, msg.c, msg);
            }
        };
    }


    /**
     * 不需要网络加载显示
     * @param type 
     * @returns 
     */
    private static isNetLoadingHide(type: E_Proto): boolean {
        return (type === E_Proto.BattleReport
            || type === E_Proto.BattleVerify
            || type === E_Proto.BattlePullRecord
            || type === E_Proto.RandomEventUpdate
            || type === E_Proto.ReloadPlayer
            || type === E_Proto.UpdateHangUpReward
            || type === E_Proto.EquipSetSortedID
            || type === E_Proto.ArenaRank
            || type === E_Proto.TrialTowerRank
            || type === E_Proto.WorldBossRank
        );
    }


    /**
     * 处理默认返回
     * @param eventID 
     * @param msg 
     * @returns 
     */
    private static processDefaultCode(protoType: E_Proto, eventID: string, msg: any): boolean {
        if (500 === msg.code) {
            SuspendTip.add('服务忙，请稍后重试:500');
            return true;
        }

        if (!msg) {
            return false;
        }

        const code: number = msg.c;
        if (code >= E_MsgCode.Success) {
            if (eventID === Proto.getEventID(E_Proto.ReloadPlayer)) {
                this.timeoutCount = 0;
                this.lastSendLoadPlayerTime = ITimer.getClientTime();
            }
            return false;
        }

        switch (code) {
            case this.PROTO_TIMEOUT_MSG_CODE:
                if (!this.isNetLoadingHide(protoType)) {
                    SuspendTip.add('网络请求超时，请稍后重试');
                }
                break;

            case E_MsgCode.SqlError:
            case E_MsgCode.RpcErrpr:
                console.error(msg.m);
                break;

            default:
                break;
        }

        ProtoComTip.addComTip(code, msg.i, msg.error_id, msg);

        //默认还是要广播出去的
        IAsync.dispatch(eventID, code, msg);

        return true;
    }
}