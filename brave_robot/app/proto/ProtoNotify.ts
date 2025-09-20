import { E_SystemNotifyType } from "../data/defs/systems/E_SystemNotifyType";
import { ArenaRankReward } from "../data/struct/ArenaRankReward";
import { ChatMessage } from "../data/struct/ChatMessage";
import { Player } from "../data/struct/Player";
import { WorldBossRankReward } from "../data/struct/WorldBossRankReward";


/**
 * 协议通知相关
 */
export abstract class ProtoNotify {


    /**
     * 处理
     * @param msg 
     */
    public static process(t: E_SystemNotifyType, msg: string, player: Player): void {

        if (!player) {
            return;
        }

        switch (t) {
            default:
                console.error('未处理的后端通知类型：' + t);
                break;

            case E_SystemNotifyType.InfoUpdate:
                {
                    player.processUpdate(msg);
                }
                break;

            case E_SystemNotifyType.WorldBossRankReward:
                {
                    const r = WorldBossRankReward.create(msg);
                    if (r) {
                        const wb = player.worldBoss;
                        const oldv = wb.putRankReward(r.time, r);
                        if (oldv) {
                            oldv.destroy();
                        }
                        if (!wb.rankJoined || r.rankIndex < wb.maxRankIndex) {
                            wb.rankJoined = true;
                            wb.maxRankIndex = r.rankIndex;
                        }
                    }
                }
                break;

            case E_SystemNotifyType.ArenaRankReward:
                {
                    const r = ArenaRankReward.create(msg);
                    if (r) {
                        const oldv = player.arena.putRankReward(r.time, r);
                        if (oldv) {
                            oldv.destroy();
                        }
                    }
                }
                break;
        }
    }


    /**
     * 处理聊天
     * @param msg 
     */
    public static processChat(msg: string | string[]): void {
        if (!msg) {
            return;
        }
        if (msg instanceof Array) {
            for (let i = 0, len = msg.length; i < len; i++) {
                const chatMsg = ChatMessage.create(msg[i]);
                // IAsync.dispatch(IAsync.getEventId(E_AsyncEvent.ChatNotify), chatMsg);
            }
        }
        else {
            const chatMsg = ChatMessage.create(msg);
            // IAsync.dispatch(IAsync.getEventId(E_AsyncEvent.ChatNotify), chatMsg);
        }
    }
}