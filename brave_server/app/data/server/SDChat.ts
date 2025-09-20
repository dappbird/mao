import { Application, FrontendOrBackendSession, getLogger } from "pinus";
import { E_ChatChannel } from "../defs/chat/E_ChatChannel";
import { E_ChatParamNum } from "../defs/chat/E_ChatParamNum";
import { E_ChatParamStr } from "../defs/chat/E_ChatParamStr";
import { E_ChatSenderType } from "../defs/chat/E_ChatSenderType";
import { E_GameConfig } from "../defs/com/E_GameConfig";
import { E_TimeConfig } from "../defs/com/E_TimeConfig";
import { E_MsgCode } from "../defs/proto/E_MsgCode";
import { ChatMessage } from "../struct/ChatMessage";
import { Player } from "../struct/Player";
import { SystemPlayer } from "../struct/SystemPlayer";


/**需要通知的标记位 */
export const CHAT_RETURN_MSG_FLAG = 'chat_notify_msgs';


/**
 * 数据-聊天
 */
export class SDChat {

    /**新消息到来事件 */
    public static readonly CHAT_NEW_MSG_NOTIFY_EVENT = 'CHAT_NEW_MSG_NOTIFY_EVENT';

    //client-export-end (客户端以下代码不导出)

    /**聊天记录保存数量 */
    public static readonly CHAT_LOG_MAX_COUNT = 100;
    /**消息通知名 */
    public static readonly CHAT_NOTIFY_NAME = 'onPlayerChat';
    /**本服务聊天指定频道（如军团，私人系统） */
    public static readonly LOCAL_SERVER_TYPE_CHANNEL_NAME = 'LOCAL_SERVER_TYPE_CHANNEL_NAME_';
    /**本服务聊天名前缀 */
    public static readonly LOCAL_SERVER_CHAT_LOG_NAME_PREV = 'LOCAL_SERVER_CHAT_LOG_NAME_';

    /**检测数量中 */
    private static inCheckCount = false;


    /**
     * 获取默认聊天信息
     * @param app 
     * @param session 
     * @param nowTime 
     * @param channel 
     * @param senderMain 
     * @param player 与 sysPlayer必须一个有值
     * @param sysPlayer 
     * @returns 
     */
    public static async getDefChatMessage(
        app: Application,
        session: FrontendOrBackendSession,
        nowTime: number,
        channel: E_ChatChannel,
        senderMain: E_ChatSenderType,
        player?: Player,
        sysPlayer?: SystemPlayer
    ) {

        const chatMsg = ChatMessage.create();
        chatMsg.channel = channel;
        chatMsg.sendTime = nowTime;
        chatMsg.senderMain = senderMain;

        if (sysPlayer) {
            chatMsg.putParamNum(E_ChatParamNum.ServerId, sysPlayer.serverId);
            chatMsg.putParamStr(E_ChatParamStr.ServerName, sysPlayer.serverName);
        }
        else if (player) {
            chatMsg.putParamNum(E_ChatParamNum.ServerId, player.server.serverId);
            chatMsg.putParamStr(E_ChatParamStr.ServerName, player.server.serverName);
            chatMsg.putParamNum(E_ChatParamNum.PlayerId, player.playerId);
        }
        else {
            getLogger('chat').error('getDefChatMessage with player and sysPlayer === null.');
            // const dbInfo = DBInfo.create().init(E_DBType.SystemPlayer, SDServer.SYSTEM_PLAYER_ID);
            // await DBUtils.load(app, session, dbInfo);
            // DBUtils.parse(dbInfo);
            // sysPlayer = dbInfo.classData;
            // if (sysPlayer) {
            //     chatMsg.putParamNum(E_ChatParamNum.ServerId, sysPlayer.serverId);
            //     chatMsg.putParamStr(E_ChatParamStr.ServerName, sysPlayer.serverName);
            // }
            // dbInfo.destroy();
        }

        return chatMsg;
    }


    /**
     * 获取指定类型的通道名
     * @param type 
     * @param serverId 
     * @param id 
     * @returns 
     */
    public static getTypeChannelName(
        type: E_ChatChannel,
        serverId: number,
        id: number
    ): string {
        return this.LOCAL_SERVER_TYPE_CHANNEL_NAME + type + '_' + serverId + '_' + id;
    }


    /**
    * 获取指定类型的聊天记录名
    * @param type 
    * @param serverId
    * @param id 
    * @returns 
    */
    public static getTypeChatLogSetName(
        type: E_ChatChannel,
        serverId: number,
        id: number
    ): string {
        return this.LOCAL_SERVER_CHAT_LOG_NAME_PREV + type + '_' + serverId + '_' + id;
    }


    /**
     * 获取logid
     * @param logId 
     */
    public static getChatLogKey(logId: number): string {
        return 'BRAVE_CHAT_' + logId;
    }


    /**
     * 发送完毕
     * @param app 
     * @param session 
     * @param msg 如果是结构体会被自动释放
     * @param msgStrv
     */
    public static async sendComplete(
        app: Application,
        session: FrontendOrBackendSession,
        msg: ChatMessage | string,
        msgStrv?: string
    ) {

        if (msg instanceof ChatMessage) {
            msgStrv = msgStrv || msg.stringify(true);
        }
        else {
            msgStrv = msgStrv || msg;
            msg = ChatMessage.create(msgStrv);
        }

        if (msg.channel === E_ChatChannel.World) {
            const code = await app.rpc.chat_world.ChatWorld.send(session, msgStrv);
            msg.destroy();
            msg = null;
            return code;
        }

        const channelId = this.getChannelId(msg);
        const serverId = msg.getParamNum(E_ChatParamNum.ServerId);

        //发送信息
        {
            const channelName = this.getTypeChannelName(msg.channel, serverId, channelId);
            const success = await app.rpc.chat.ChatServer.notify(
                session,
                channelName,
                this.CHAT_NOTIFY_NAME,
                msgStrv,
                serverId
            );

            if (!success) {
                msg.destroy();
                return E_MsgCode.ChatChannelNotFound;
            }
        }

        //存储记录
        await this.saveChatMessage(app, session, msg, msgStrv);
        msg.destroy();

        return 0;
    }


    /**
     * 存储聊天信息
     * @param app 
     * @param session
     * @param msg 
     * @param msgStrv 
     * @returns 
     */
    public static async saveChatMessage(
        app: Application,
        session: FrontendOrBackendSession,
        msg: ChatMessage | string,
        msgStrv?: string
    ) {

        let newCreate = false;
        if (msg instanceof ChatMessage) {
            msgStrv = msgStrv || msg.stringify(true);
        }
        else {
            msgStrv = msgStrv || msg;
            msg = ChatMessage.create(msgStrv);
            newCreate = true;
        }

        const channelId = this.getChannelId(msg);
        const serverId = msg.channel === E_ChatChannel.World ? 0 : msg.getParamNum(E_ChatParamNum.ServerId);
        const chatLogSetName = this.getTypeChatLogSetName(msg.channel, serverId, channelId);

        const logId = await app.rpc.data.RedisUtils.incID(session, serverId, E_GameConfig.INC_ID_CHAT);
        const chatKey = this.getChatLogKey(logId);

        await app.rpc.data.RedisUtils.setSS(session, serverId, chatKey, msgStrv || msg.stringify(true));
        await app.rpc.data.RedisUtils.zadd(session, serverId, chatLogSetName, msg.sendTime, chatKey);
        await app.rpc.data.RedisUtils.expire(session, serverId, chatKey, E_TimeConfig.Day / E_TimeConfig.Second * 30);   //30天有效期

        //释放
        if (newCreate) {
            msg.destroy();
        }
        msg = null;

        if (this.inCheckCount) {
            return true;
        }

        this.inCheckCount = true;

        try {

            //超过数量判定
            const count = await app.rpc.data.RedisUtils.zcard(session, serverId, chatLogSetName);
            if (count <= this.CHAT_LOG_MAX_COUNT) {
                return true;
            }

            //删除记录
            const rs = await app.rpc.data.RedisUtils.zrevrange(session, serverId, chatLogSetName, this.CHAT_LOG_MAX_COUNT, -1, false);
            if (rs && rs.length > 0) {
                await app.rpc.data.RedisUtils.delSS(session, serverId, rs);
            }

            //删除排序
            await app.rpc.data.RedisUtils.zremrangebyrank(session, serverId, chatLogSetName, 0, count - this.CHAT_LOG_MAX_COUNT);

            return true;
        }
        catch {
            return false;
        }
        finally {
            this.inCheckCount = false;
        }
    }


    /**
     * 获取聊天的渠道id
     * @param msg 
     * @returns 
     */
    public static getChannelId(msg: ChatMessage): number {
        switch (msg.channel) {
            case E_ChatChannel.World: return 0;
            case E_ChatChannel.Server: return msg.getParamNum(E_ChatParamNum.ServerId);
            case E_ChatChannel.Legion: return msg.getParamNum(E_ChatParamNum.LegionId);
            case E_ChatChannel.System: return msg.getParamNum(E_ChatParamNum.PlayerId);

            default:
                console.error('unknown channel in chat id = ' + msg.channel);
                break;
        }
        return 0;
    }


    /**
     * 获取聊天的渠道id
     * @param channel 
     * @param player 
     * @returns 
     */
    public static getChannelIdByPlayer(channel: E_ChatChannel, player: Player): number {
        switch (channel) {
            case E_ChatChannel.World: return 0;
            case E_ChatChannel.Server: return player.server.serverId;
            case E_ChatChannel.Legion: return player.legion.legionId;
            case E_ChatChannel.System: return player.playerId;
            default:
                console.error('unknown channel in chat id = ' + channel);
                break;
        }
        return 0;
    }


    /**
     * 添加频道成员
     * @param app 
     * @param channelName 
     * @param uid 
     * @param sid 
     * @param create 
     * @returns 
     */
    public static async addChannelMember(
        app: Application,
        channelName: string,
        uid: string,
        sid: string,
        create = true
    ) {
        const channelService = app.get("channelService");
        const channel = channelService.getChannel(channelName, create);
        if (!channel) {
            return null;
        }

        if (sid) {
            const info = channel.getMember(uid);
            if (!info || info.sid !== sid) {
                if (info) {
                    channel.removeMember(uid);
                }
                channel.add(uid, sid);
            }
        }

        return channel;
    }


    /**
     * 移除频道成员
     * @param channelName 
     * @param uid 
     * @param sid 
     * @param emptyDestroy
     * @returns 
     */
    public static async removeChannelMember(
        app: Application,
        channelName: string,
        uid: string,
        sid: string,
        emptyDestroy = true
    ) {
        const channelService = app.get("channelService");
        const channel = channelService.getChannel(channelName, false);
        if (!channel) {
            return;
        }

        const info = channel.getMember(uid);
        if (!info || info.sid !== sid) {
            return;
        }

        channel.removeMember(uid);

        if (emptyDestroy && channel.getUserAmount() <= 0) {
            channel.destroy();
        }
    }
}