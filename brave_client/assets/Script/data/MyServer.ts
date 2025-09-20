import { Api } from '../api/Api';
import { IAsync } from '../api/event/IAsync';
import { WndMgr } from '../api/nodes/wnd/WndMgr';
import { HashMap } from '../api/struct/HashMap';
import { ITimer } from '../api/timer/ITimer';
import { E_AsyncEvent } from '../game/E_AsyncEvent';
import { E_Proto } from '../proto/E_Proto';
import { Proto } from '../proto/Proto';
import { ProtoNotify } from '../proto/ProtoNotify';
import { ProtoUtils } from '../proto/ProtoUtils';
import { ClientActor } from '../wnds/battle/data/ClientActor';
import { WndNetLoading } from '../wnds/com/WndNetLoading';
import { E_ChatChannel } from './defs/chat/E_ChatChannel';
import { E_RandomEventType } from './defs/random_event/E_RandomEventType';
import { CDEquipment } from './excel/CDEquipment';
import { SDChat } from './server/SDChat';
import { ChatMessage } from './struct/ChatMessage';
import { Equip } from './struct/Equip';
import { EquipManager, E_EquipManager } from './struct/EquipManager';
import { E_Player, Player } from './struct/Player';


/**服务器入口 */
export abstract class MyServer {

    /**服务器地址-内网 */
   // public static serverUrl = '192.168.2.30';
   public static serverUrl = '127.0.0.1';

    //外网-测试服
    // public static serverUrl = '42.192.84.224';

    /**外网-正式服 */
    //public static serverUrl = '120.26.68.58';

    // public static  serverUrl = '192.168.1.11';

    // public static serverUrl = '192.168.11.96';

    // public static  serverUrl = '192.168.2.3';

    /**是否在线 */
    public static isOnLine = false;
    /**存在掉线提示 */
    public static bOfflineTipWndExist = false;

    /**玩家-服务器数据 */
    public static sdPlayer: Player = null;


    /**聊天记录 */
    public static chatMsgMap = new HashMap<E_ChatChannel, ChatMessage[]>();
    /**历史记录载入完毕 */
    public static chatHistroyLoaded = false;

    /**玩家-主线战斗数据 */
    public static battleMainStageActor: ClientActor = null;


    /**主动断开 */
    public static activeToDisconnect = false;



    /**初始化 */
    public static init(): void {
        this.clear();
        Proto.init();
        this.initData();
        this.initUpdataEvent();
        this.transformEvent();
    }


    /**清空数据 */
    private static clear(): void {
        Api.offAll(this);
        this.clearData();
        this.clearNet();
        this.clearChat();
    }


    /**数据初始化*/
    private static initData(): void {
        this.sdPlayer = Player.create();
    }


    /**销毁数据 */
    private static clearData(): void {
        if (this.sdPlayer) {
            this.sdPlayer.destroy();
            this.sdPlayer = null;
        }
    }

    /**网络初始化回调 */
    private static initNetCallback: Function = null;

    /**
     * 联网初始化
     * @param cb 
     */
    public static initNet(cb: Function): void {

        ProtoUtils.init();

        this.initNetCallback = cb;

        pinus.on('close', this.pinusCloseListener);
        pinus.on('heartbeat timeout', this.pinusHeartbeatTimeoutListener);

        //开始连接，延迟两帧是给pinus底层时间
        let port = 3020;
        if (this.serverUrl.indexOf('127.0.') === -1) {
            port += ITimer.getClientTime() % 6;
        }


        ITimer.frameOnce(2, this, () => {
            this.activeToDisconnect = false;
            pinus.init({
                host: this.serverUrl,
                port: port,
                log: true
            }, (wb: WebSocket) => {
                cb && cb(true);
                this.initNetCallback = null;
                pinus.on('onPlayerNotify', this.onPlayerNotify);
                pinus.on('onPlayerChat', this.onPlayerChat);
            });
        });
    }


    /**
    * 清空联网请求
    */
    public static clearNet(): void {

        this.isOnLine = false;

        ProtoUtils.clear();
        pinus.off('disconnect', this.pinusCloseListener);
        pinus.off('close', this.pinusCloseListener);
        pinus.off('heartbeat timeout', this.pinusHeartbeatTimeoutListener);
        pinus.off('onPlayerNotify', this.onPlayerNotify);
        pinus.off('onPlayerChat', this.onPlayerChat);

        this.activeToDisconnect = true;
        pinus.disconnect();

        //关闭转圈
        let wnd = WndMgr.getWindowsByClass(WndNetLoading);
        if (wnd) {
            wnd.close();
        }
    }


    /**
     * 初始化聊天
     */
    public static initChat(): void {
        this.clearChat();
        IAsync.off(IAsync.getEventId(E_AsyncEvent.ChatNotify), this, this.listenNewChatMsg);
        IAsync.on(IAsync.getEventId(E_AsyncEvent.ChatNotify), this, this.listenNewChatMsg);
        //请求聊天历史信息
        Proto.reqChatHistroy();
        IAsync.on(Proto.getEventID(E_Proto.ChatHistroy), this, () => {
            this.chatHistroyLoaded = true;
        });
    }


    /**
     *  收听新信息
     * @param msg 
     * @returns 
     */
    private static listenNewChatMsg(msg: ChatMessage, isAllData: boolean): void {
        if (!msg || !this.chatHistroyLoaded) {
            return;
        }
        const list = this.chatMsgMap.get(msg.channel);
        list.push(msg);
        if (!isAllData) {
            IAsync.dispatch(SDChat.CHAT_NEW_MSG_NOTIFY_EVENT, msg);
        }

    }


    /**清空聊天信息 */
    private static clearChat(): void {
        for (let i = E_ChatChannel.Unknown + 1, len = E_ChatChannel.EnumCount; i < len; i++) {
            const list = this.chatMsgMap.get(i);
            if (!list) {
                this.chatMsgMap.put(i, []);
                continue;
            }
            for (let j = list.length - 1; j >= 0; j--) {
                list[j].destroy();
            }
            list.length = 0;
        }
        this.chatHistroyLoaded = false;
    }

    /**
    * 聊天通知
    * @param msg 
    */
    private static onPlayerChat(msg: any): void {
        if (MyServer.sdPlayer) {
            ProtoNotify.processChat(msg);
        }
    }


    /**
     * 后端通知
     * @param msg 
     */
    private static onPlayerNotify(msg: any): void {
        if (MyServer.sdPlayer) {
            ProtoNotify.process(msg.t, msg.msg);
        }
    }


    /**
     * 断开链接
     */
    private static pinusCloseListener(): void {

        console.info('on pinusCloseListener......');

        //注意这边的this不是myserver
        if (MyServer.initNetCallback) {
            MyServer.initNetCallback(false);
            MyServer.initNetCallback = null;
        }

        if (!MyServer.activeToDisconnect) {
            ITimer.frameOnce(1, MyServer, MyServer.dispatchNetInactive);
        }
    }


    /**
     * 广播网络不可用
     */
    private static dispatchNetInactive(): void {
        IAsync.dispatch(IAsync.getEventId(E_AsyncEvent.NetInactive));
    }


    /**
    * 心跳超时
    */
    private static pinusHeartbeatTimeoutListener(): void {

        console.info('on pinusHeartbeatTimeoutListener......');

        //注意这边的this不是myserver
        if (MyServer.initNetCallback) {
            MyServer.initNetCallback(false);
            MyServer.initNetCallback = null;
        }
        if (!MyServer.activeToDisconnect) {
            ITimer.frameOnce(1, MyServer, MyServer.dispatchNetInactive);
        }
    }


    /**
     * 数据更新监听
     */
    private static initUpdataEvent() {

        //游戏登陆
        IAsync.on(Proto.getEventID(E_Proto.LoginGame), this, (code: number, player: Player) => {
            if (code === 0 && player) {
                this.clearData();
                this.sdPlayer = player;
            }
        });

        //装备-穿戴
        IAsync.on(Proto.getEventID(E_Proto.EquipWear), this, (code: number, id: number, oldID: number) => {
            if (code === 0) {
                const equip = this.sdPlayer.equipManager.getEquip(id);
                const config = CDEquipment.getData(equip.configId);
                const oldID = this.sdPlayer.equipManager.putWear(config.group, id);
                //广播
                IAsync.dispatch(IAsync.getEventId(E_AsyncEvent.Equip_OnOff), config.group, id, oldID);
            }
        });

        //装备-脱下
        IAsync.on(Proto.getEventID(E_Proto.EquipRemove), this, (code: number, id: number) => {
            if (code === 0) {
                const equip = this.sdPlayer.equipManager.getEquip(id);
                const config = CDEquipment.getData(equip.configId);
                this.sdPlayer.equipManager.putWear(config.group, 0);
                //广播
                IAsync.dispatch(IAsync.getEventId(E_AsyncEvent.Equip_OnOff), config.group, 0, id);
            }
        });

        const loadNewPlayer = (code: number, player: Player) => {
            if (0 === code && player) {
                const u = player.getCompareInfo(this.sdPlayer);
                this.sdPlayer.processUpdate(u);
                player.destroy();
            }
        };

        //重新载入角色
        IAsync.on(Proto.getEventID(E_Proto.ReloadPlayer), this, loadNewPlayer);
        //重新登陆
        IAsync.on(Proto.getEventID(E_Proto.ReLogin), this, loadNewPlayer);

        //训练
        IAsync.on(Proto.getEventID(E_Proto.Train), this, (code: number, pos: number) => {
            if (0 === code) {
                IAsync.dispatch(IAsync.getEventId(E_AsyncEvent.TrainPosLevelUp), pos);
            }
        });

        //共鸣
        IAsync.on(Proto.getEventID(E_Proto.Resonate), this, (code: number) => {
            if (0 === code) {
                IAsync.dispatch(IAsync.getEventId(E_AsyncEvent.TrainResonateUpdate));
            }
        });

        //随机事件-激活
        IAsync.on(Proto.getEventID(E_Proto.RandomEventActive), this, (code: number, info: any[]) => {
            if (0 === code && info) {
                if (info[0] === E_RandomEventType.Stage) {
                    IAsync.dispatch(IAsync.getEventId(E_AsyncEvent.BattleReportHaveToUpdate));
                }
            }
        });
    }


    /**
     * 更新角色数据监听
     * @param msg 
     */
    public static updatePlayerDataListener(msg: any): void {
        if (msg && msg.c === 0 && msg.uuu && msg.uuu.length > 0) {
            this.sdPlayer.processUpdate(msg.uuu);
        }
    }


    /**
     * 转换消息
     */
    private static transformEvent(): void {

        IAsync.on(Player.EVENT_ID, this, (idx: number, id: number, newv: number, oldv: number) => {
            if (idx === E_Player.ITEM_NUM) {
                IAsync.dispatch(IAsync.getEventId(E_AsyncEvent.ItemNumUpdate), id, newv, oldv);
            }
        });

        IAsync.on(EquipManager.EVENT_ID, this, (idx: number, id: number, ctrl: number) => {
            if (idx === E_EquipManager.EQUIP) {
                if (0 === ctrl) {
                    IAsync.dispatch(IAsync.getEventId(E_AsyncEvent.Equip_Destroy), id);
                }
                else if (1 === ctrl) {
                    IAsync.dispatch(IAsync.getEventId(E_AsyncEvent.Equip_Create), id);
                }
            }
        });

        IAsync.on(Equip.TOTAL_EVENT_ID, this, (id: number) => {
            IAsync.dispatch(IAsync.getEventId(E_AsyncEvent.Equip_Update), id);
        });
    }
}