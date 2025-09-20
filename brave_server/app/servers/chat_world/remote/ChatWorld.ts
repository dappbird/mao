
import { Application, FrontendOrBackendSession } from "pinus";
import { E_ChatChannel } from "../../../data/defs/chat/E_ChatChannel";
import { E_MsgCode } from "../../../data/defs/proto/E_MsgCode";
import { SDChat } from "../../../data/server/SDChat";



export default function (app: Application) {
    return new ChatWorld(app);
}

// UserRpc的命名空间自动合并
declare global {
    interface UserRpc {
        chat_world: {
            // 一次性定义一个类自动合并到UserRpc中
            ChatWorld: RemoterClass<FrontendOrBackendSession, ChatWorld>;
        };
    }
}


/**
 * 世界聊天
 */
export class ChatWorld {

    constructor(private app: Application) {
    }


    /**
     * 发送
     * @param msgStrv 
     * @returns 
     */
    public async send(msgStrv: string) {
        const success = await SDChat.saveChatMessage(this.app, null, msgStrv);
        return success ? 0 : E_MsgCode.RedisError;
    }


    /**
     * 获取新信息
     * @param time 截止时间，不包含此时间
     * @return 记录，时间由高到低
     */
    public async getNewMsgList(time: number, endLogId: string) {

        const channelId = SDChat.getChannelIdByPlayer(E_ChatChannel.World, null);
        const chatLogSetName = SDChat.getTypeChatLogSetName(E_ChatChannel.World, 0, channelId);
        const session = null;
        const serverId = 0;

        let infos: string[] = null;

        if (endLogId) {
            const idx = await this.app.rpc.data.RedisUtils.zrevrank(session, serverId, chatLogSetName, endLogId);
            if (typeof (idx) === 'number' && idx >= 0) {
                infos = await this.app.rpc.data.RedisUtils.zrevrange(session, serverId, chatLogSetName, 0, idx, true);
            }
        }

        if (!infos) {
            infos = await this.app.rpc.data.RedisUtils.zrevrange(session, serverId, chatLogSetName, 0, SDChat.CHAT_LOG_MAX_COUNT, true);
        }

        const msgList: string[] = [];

        for (let i = 0, len = infos.length; i < len; i += 2) {
            const t = Number(infos[i + 1]);
            if (t <= time) {
                break;
            }
            const logId = infos[i];
            const msg = await this.app.rpc.data.RedisUtils.getSS(session, serverId, logId);
            if (msg && typeof (msg) === 'string' && msg.length > 0) {
                msgList.push(msg);
            }
        }

        if (infos.length > 0) {
            msgList.push(infos[0]);
        }
        else {
            msgList.push('_noexist_');
        }

        return msgList;
    }
}