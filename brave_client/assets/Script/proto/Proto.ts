import { IAsync } from '../api/event/IAsync';
import { HashMap } from '../api/struct/HashMap';
import { ITimer } from '../api/timer/ITimer';
import { Battle } from '../battle/Battle';
import { E_BattleReportType } from '../data/defs/battle/E_BattleReportType';
import { E_ChatChannel } from '../data/defs/chat/E_ChatChannel';
import { E_RegisterType } from '../data/defs/proto/E_RegisterType';
import { MyServer } from '../data/MyServer';
import { ArenaClientHistory } from '../data/struct/ArenaClientHistory';
import { ArenaRankPlayer } from '../data/struct/ArenaRankPlayer';
import { ArenaRecord } from '../data/struct/ArenaRecord';
import { BattleDatabase } from '../data/struct/BattleDatabase';
import { BattleInitValue } from '../data/struct/BattleInitValue';
import { BattleRecords } from '../data/struct/BattleRecords';
import { BattleReport } from '../data/struct/BattleReport';
import { ChatMessage } from '../data/struct/ChatMessage';
import { Player } from '../data/struct/Player';
import { PlayerSnapshot } from '../data/struct/PlayerSnapshot';
import { RankComSnapshotClient } from '../data/struct/RankComSnapshotClient';
import { RoleList } from '../data/struct/RoleList';
import { TrialTowerSnapshotClient } from '../data/struct/TrialTowerSnapshotClient';
import { WorldBossSnapshotClient } from '../data/struct/WorldBossSnapshotClient';
import { E_AsyncEvent } from '../game/E_AsyncEvent';
import { E_Proto } from './E_Proto';
import { ProtoUtils } from './ProtoUtils';


/**
 * 协议相关
 */
export abstract class Proto {


    /**
     * 请求观看广告 (开始和结束各发一次，开始时endTime传0，结束时startTime要传跟开始时一样的时间)
     * @param startTime 
     * @param endTime 
     * @returns 
     */
    public static reqWatchAD(
        startTime: number,
        endTime: number
    ): string {
        return ProtoUtils.request(
            E_Proto.WatachAD,
            'game.WatchADHandler.watchAD',
            {
                start_time: startTime,
                end_time: endTime
            },
            this.respWatchAD
        );
    }


    /**
    * 结果
    * @param code 
    * @param msg 
    * @param eventId 
    * @returns 
    */
    private static respWatchAD(code: number, msg: any, eventId: string): boolean {
        if (code === 0) {
            IAsync.dispatch(eventId, code);
            return true;
        }
    }


    /**
     * 请求聊天记录
     * @returns 
     */
    public static reqChatHistroy(): string {
        return ProtoUtils.request(
            E_Proto.ChatHistroy,
            'chat.ChatHandler.getHistroy',
            {
                serverId: MyServer.sdPlayer.server.serverId
            },
            this.respChatHistroy
        );
    }


    /**
    * 结果
    * @param code 
    * @param msg 
    * @param eventId 
    * @returns 
    */
    private static respChatHistroy(code: number, msg: any, eventId: string): boolean {
        if (code === 0) {

            IAsync.dispatch(eventId, code);     //必须先广播，用来重置标记位
            /**旧聊天记录 */
            let isAllData = true;
            const channelList: string[][] = msg.list;
            if (channelList) {
                for (let ct = 0, ctLen = channelList.length; ct < ctLen; ct++) {
                    const list = channelList[ct];
                    if (!list || 0 === list.length) {
                        continue;
                    }
                    for (let i = 0, len = list.length; i < len; i++) {
                        const chatMsg = ChatMessage.create(list[i]);
                        IAsync.dispatch(IAsync.getEventId(E_AsyncEvent.ChatNotify), chatMsg, isAllData);
                    }
                }
            }
            return true;
        }
    }


    /**
     * 发言
     * @param channel 
     * @param msg 
     * @param time 
     * @returns 
     */
    public static reqChatSend(
        channel: E_ChatChannel,
        msg: string,
        time?: number
    ): string {
        return ProtoUtils.request(
            E_Proto.ChatSend,
            'chat.ChatHandler.send',
            {
                channel: channel,
                msg: msg,
                time: time || 0,
                serverId: MyServer.sdPlayer.server.serverId
            },
            this.respChatSend
        );
    }


    /**
    * 结果
    * @param code 
    * @param msg 
    * @param eventId 
    * @returns 
    */
    private static respChatSend(code: number, msg: any, eventId: string): boolean {
        if (code === 0) {
            IAsync.dispatch(eventId, code);
            return true;
        }
    }


    /**
    * 角色简易信息
    * @param serverId
    * @param ids [服务器id,玩家id;服务器id,玩家id] 循环存储，服务器id === 0代表本服务器
    * @returns 
    */
    public static reqPlayerSnapshot(
        serverId: number,
        ids: number[]
    ): string {
        return ProtoUtils.request(
            E_Proto.PlayerSnapshot,
            'game.PlayerHandler.getPlayerSnapshot',
            {
                server_id: serverId,
                ids: ids
            },
            this.respPlayerSnapshot
        );
    }


    /**
    * 结果
    * @param code 
    * @param msg 
    * @param eventId 
    * @returns 
    */
    private static respPlayerSnapshot(code: number, msg: any, eventId: string): boolean {
        if (code === 0) {
            const map = new HashMap<number, PlayerSnapshot>();
            const ks: number[] = msg.ks;
            const vs: string[] = msg.vs;
            const ids: number[] = msg.ids;

            for (let i = 0, len = ks.length; i < len; i++) {
                map.put(ks[i], PlayerSnapshot.create(vs[i]));
            }

            IAsync.dispatch(eventId, code, map, ids);
            return true;
        }
    }


    /**
     * 客户端信息存储
     * @param k 
     * @param v 
     * @returns 
     */
    public static reqSetClientInfo(
        k: string,
        v: string
    ): string {
        return ProtoUtils.request(
            E_Proto.ClientInfo,
            'game.Other.setClientInfo',
            {
                info_key: k,
                info_value: v
            },
            this.respSetClientInfo
        );
    }


    /**
    * 结果
    * @param code 
    * @param msg 
    * @param eventId 
    * @returns 
    */
    private static respSetClientInfo(code: number, msg: any, eventId: string): boolean {
        if (code === 0) {
            IAsync.dispatch(eventId, code);
            return true;
        }
    }

    /**
     * 通用-排行榜
     * @param rankName 
     * @param startIndex 
     * @param endIndex 
     * @param self 
     * @param count 
     * @returns 
     */
    public static reqComRank(
        rankName: string,
        startIndex: number,
        endIndex: number,
        self = true,
        count = true
    ): string {
        return ProtoUtils.request(
            E_Proto.ComRank,
            'game.RankHandler.rank',
            {
                rankName: rankName,
                startIndex: startIndex,
                endIndex: endIndex,
                self: self ? 1 : 0,
                count: count ? 1 : 0
            },
            this.respComRank
        );
    }


    /**
    * 结果
    * @param code 
    * @param msg 
    * @param eventId 
    * @returns 
    */
    private static respComRank(code: number, msg: any, eventId: string): boolean {
        if (code === 0) {
            const rankName = msg.rankName as string;
            const startIndex = msg.startIndex as number;
            const endIndex = msg.endIndex as number;
            const selfIndex = msg.index as number;
            const allCount = msg.count as number;
            const list: string[] = msg.list;

            const rankPlayerList: RankComSnapshotClient[] = [];

            for (let i = 0, len = list.length; i < len; i++) {
                rankPlayerList.push(RankComSnapshotClient.create(list[i]));
            }

            IAsync.dispatch(eventId, code, startIndex, endIndex, rankPlayerList, selfIndex, allCount, rankName);

            return true;
        }
    }


    /**
     * 竞技场-跨日更新
     * @returns 
     */
    public static reqArenaDailyUpdate(): string {
        return ProtoUtils.request(
            E_Proto.ArenaDailyUpdate,
            'game.ArenaHandler.dailyUpdate',
            {
            },
            this.respArenaDailyUpdate
        );
    }


    /**
     * 结果
     * @param code 
     * @param msg 
     * @param eventId 
     * @returns 
     */
    private static respArenaDailyUpdate(code: number, msg: any, eventId: string): boolean {
        if (code === 0) {
            IAsync.dispatch(eventId, code);
            return true;
        }
    }


    /**
    * 竞技场-排行榜
    * @returns 
    */
    public static reqArenaRank(
        startIndex: number,
        endIndex: number,
        self = true,
        count = true
    ): string {
        return ProtoUtils.request(
            E_Proto.ArenaRank,
            'game.ArenaHandler.rank',
            {
                startIndex: startIndex,
                endIndex: endIndex,
                self: self ? 1 : 0,
                count: count ? 1 : 0
            },
            this.respArenaRank
        );
    }


    /**
     * 结果
     * @param code 
     * @param msg 
     * @param eventId 
     * @returns 
     */
    private static respArenaRank(code: number, msg: any, eventId: string): boolean {
        if (code === 0) {

            const startIndex = msg.startIndex as number;
            const endIndex = msg.endIndex as number;
            const selfIndex = msg.index as number;
            const allCount = msg.count as number;
            const list: string[] = msg.list;

            const rankPlayer: ArenaRankPlayer[] = [];

            for (let i = 0, len = list.length; i < len; i++) {
                rankPlayer.push(ArenaRankPlayer.create(list[i]));
            }

            IAsync.dispatch(eventId, code, startIndex, endIndex, rankPlayer, selfIndex, allCount);

            return true;
        }
    }


    /**
     * 竞技场-购买挑战卷轴
     * @returns 
     */
    public static reqArenaBuyReel(buyNum = 1): string {
        return ProtoUtils.request(
            E_Proto.ArenaBuyReel,
            'game.ArenaHandler.buyReel',
            {
                num: buyNum
            },
            this.respArenaBuyReel
        );
    }


    /**
     * 结果
     * @param code 
     * @param msg 
     * @param eventId 
     * @returns 
     */
    private static respArenaBuyReel(code: number, msg: any, eventId: string): boolean {
        if (code === 0) {
            const num: number = msg.num;
            IAsync.dispatch(eventId, code, num);
            return true;
        }
    }


    /**
    * 竞技场-刷新对手
    * @returns 
    */
    public static reqArenaRefreshEnemy(): string {
        return ProtoUtils.request(
            E_Proto.ArenaRefreshEnemy,
            'game.ArenaHandler.refreshEnemy',
            {
            },
            this.respArenaRefreshEnemy
        );
    }


    /**
     * 结果
     * @param code 
     * @param msg 
     * @param eventId 
     * @returns 
     */
    private static respArenaRefreshEnemy(code: number, msg: any, eventId: string): boolean {
        if (code === 0) {
            IAsync.dispatch(eventId, code);
            return true;
        }
    }


    /**
     * 竞技场-历史记录详情
     * @returns 
     */
    public static reqArenaGetHistory(ids: number[]): string {
        return ProtoUtils.request(
            E_Proto.ArenaGetHistory,
            'game.ArenaHandler.getHistory',
            {
                record_ids: ids
            },
            this.respArenaGetHistory
        );
    }


    /**
     * 结果
     * @param code 
     * @param msg 
     * @param eventId 
     * @returns 
     */
    private static respArenaGetHistory(code: number, msg: any, eventId: string): boolean {
        if (code === 0) {
            const history: string = msg.history;
            const hv = ArenaClientHistory.create().parse(history);
            IAsync.dispatch(eventId, code, hv);
            return true;
        }
    }


    /**
    * 竞技场-宠物下阵
    * @returns 
    */
    public static reqArenaPetOff(petId: number): string {
        return ProtoUtils.request(
            E_Proto.ArenaPetOff,
            'game.ArenaHandler.petOff',
            {
                id: petId
            },
            this.respArenaPetOff
        );
    }


    /**
     * 结果
     * @param code 
     * @param msg 
     * @param eventId 
     * @returns 
     */
    private static respArenaPetOff(code: number, msg: any, eventId: string): boolean {
        if (code === 0) {
            const petId: number = msg.petId;
            IAsync.dispatch(eventId, code, petId);
            return true;
        }
    }


    /**
     * 竞技场-宠物上阵
     * @returns 
     */
    public static reqArenaPetOn(petId: number): string {
        return ProtoUtils.request(
            E_Proto.ArenaPetOn,
            'game.ArenaHandler.petOn',
            {
                id: petId
            },
            this.respArenaPetOn
        );
    }


    /**
     * 结果
     * @param code 
     * @param msg 
     * @param eventId 
     * @returns 
     */
    private static respArenaPetOn(code: number, msg: any, eventId: string): boolean {
        if (code === 0) {
            const petId: number = msg.petId;
            const pos: number = msg.pos;
            IAsync.dispatch(eventId, code, petId, pos);
            return true;
        }
    }


    /**
     * 竞技场-创建邮件
     * @returns 
     */
    public static reqArenaCreateMail(): string {
        return ProtoUtils.request(
            E_Proto.ArenaCreateMail,
            'game.ArenaHandler.createMail',
            {
            },
            this.respArenaCreateMail
        );
    }


    /**
     * 结果
     * @param code 
     * @param msg 
     * @param eventId 
     * @returns 
     */
    private static respArenaCreateMail(code: number, msg: any, eventId: string): boolean {
        if (code === 0) {
            IAsync.dispatch(eventId, code);
            return true;
        }
    }


    /**
    * 更新活动状态
    * @returns 
    */
    public static reqActivityUpdate(): string {
        return ProtoUtils.request(
            E_Proto.ActivityUpdate,
            'game.Other.updateActivity',
            {
            },
            this.respActivityUpdate
        );
    }


    /**
     * 结果
     * @param code 
     * @param msg 
     * @param eventId 
     * @returns 
     */
    private static respActivityUpdate(code: number, msg: any, eventId: string): boolean {
        if (code === 0) {
            IAsync.dispatch(eventId, code);
            return true;
        }
    }


    /**
     * 图鉴-领取奖励
     * @returns 
     */
    public static reqHandBookReward(id: number): string {
        return ProtoUtils.request(
            E_Proto.HandBookGetReward,
            'game.Other.getHandBookReward',
            {
                id: id
            },
            this.respHandBookReward
        );
    }


    /**
     * 结果
     * @param code 
     * @param msg 
     * @param eventId 
     * @returns 
     */
    private static respHandBookReward(code: number, msg: any, eventId: string): boolean {
        if (code === 0) {
            const id: number = msg.i;
            const drop: string = msg.drop;
            IAsync.dispatch(eventId, code, drop, id);
            return true;
        }
    }


    /**
    * 商城-更新信息
    * @returns 
    */
    public static reqShopUpdate(): string {
        return ProtoUtils.request(
            E_Proto.ShopUpdate,
            'game.ShopHandler.update',
            {
            },
            this.respShopUpdate
        );
    }


    /**
     * 结果
     * @param code 
     * @param msg 
     * @param eventId 
     * @returns 
     */
    private static respShopUpdate(code: number, msg: any, eventId: string): boolean {
        if (code === 0) {
            IAsync.dispatch(eventId, code);
            return true;
        }
    }


    /**
     * 商城-刷新
     * @param shopId 
     * @returns 
     */
    public static reqShopRefresh(shopId: number): string {
        return ProtoUtils.request(
            E_Proto.ShopRefresh,
            'game.ShopHandler.refresh',
            {
                shop_id: shopId
            },
            this.respShopRefresh
        );
    }


    /**
     * 结果
     * @param code 
     * @param msg 
     * @param eventId 
     * @returns 
     */
    private static respShopRefresh(code: number, msg: any, eventId: string): boolean {
        if (code === 0) {
            IAsync.dispatch(eventId, code);
            return true;
        }
    }


    /**
     * 商城购买
     * @param shopId 
     * @param goodId 
     * @param times 购买次数
     * @returns 
     */
    public static reqShopBuy(shopId: number, goodId: number, times: number): string {
        return ProtoUtils.request(
            E_Proto.ShopBuy,
            'game.ShopHandler.buy',
            {
                shop_id: shopId,
                good_id: goodId,
                times: times,
            },
            this.respShopBuy
        );
    }


    /**
     * 结果
     * @param code 
     * @param msg 
     * @param eventId 
     * @returns 
     */
    private static respShopBuy(code: number, msg: any, eventId: string): boolean {
        if (code === 0) {
            const drop: string = msg.drop;
            IAsync.dispatch(eventId, code, drop);
            return true;
        }
    }


    /**
     * GM命令
     * @returns 
     */
    public static reqGMCmd(cmd: string): string {
        return ProtoUtils.request(
            E_Proto.GMCMD,
            'game.GMHandler.cmd',
            {
                cmd: cmd
            },
            this.respGMCmd
        );
    }


    /**
    * 结果
    * @param msg 
    */
    private static respGMCmd(code: number, msg: any, eventId: string): boolean {
        if (code === 0) {
            IAsync.dispatch(eventId, code);
            return true;
        }
    }

    /**
     * 其他
     * @returns 
     */
    public static reqOtherTest(idx: number): string {
        return ProtoUtils.request(
            E_Proto.OtherTest,
            'game.Other.test',
            {
                index: idx
            },
            this.respTest
        );
    }


    /**
    * 结果
    * @param msg 
    */
    private static respTest(code: number, msg: any, eventId: string): boolean {
        if (code === 0) {
            const index: number = msg.index;
            IAsync.dispatch(eventId, code, index);
            return true;
        }
        //E_ProtoTalent or E_MsgCode
    }

    /**
    * 天赋-升级
    * @returns 
    */
    public static reqTalentLevelUp(talentID: number): string {
        return ProtoUtils.request(
            E_Proto.TalentLevelUp,
            'game.TalentHandler.levelup',
            {
                id: talentID
            },
            this.respTalentLevelUp
        );
    }


    /**
    * 结果
    * @param msg 
    */
    private static respTalentLevelUp(code: number, msg: any, eventId: string): boolean {
        if (code === 0) {
            IAsync.dispatch(eventId, code);
            return true;
        }
        //E_ProtoTalent or E_MsgCode
    }


    /**
     * 天赋-激活
     * @returns 
     */
    public static reqTalentActivate(talentID: number): string {
        return ProtoUtils.request(
            E_Proto.TalentActivate,
            'game.TalentHandler.activate',
            {
                id: talentID
            },
            this.respTalentActivate
        );
    }


    /**
    * 结果
    * @param msg 
    */
    private static respTalentActivate(code: number, msg: any, eventId: string): boolean {
        if (code === 0) {
            IAsync.dispatch(eventId, code);
            return true;
        }
        //E_ProtoTalent or E_MsgCode
    }


    /**
    * 天赋-重置
    * @returns 
    */
    public static reqTalentReset(): string {
        return ProtoUtils.request(
            E_Proto.TalentReset,
            'game.TalentHandler.reset',
            {
            },
            this.respTalentReset
        );
    }


    /**
    * 结果
    * @param msg 
    */
    private static respTalentReset(code: number, msg: any, eventId: string): boolean {
        if (code === 0) {
            IAsync.dispatch(eventId, code);
            return true;
        }
        //E_MsgCode.ItemNotEnough
    }


    /**
    * 任务领奖励
    * @returns 
    */
    public static reqWelfareSignIn(): string {
        return ProtoUtils.request(
            E_Proto.WelfareSignIn,
            'game.WelfareHandler.signIn',
            {
            },
            this.respWelfareSignIn
        );
    }


    /**
    * 结果
    * @param msg 
    */
    private static respWelfareSignIn(code: number, msg: any, eventId: string): boolean {
        if (code === 0) {
            const drop: string = msg.drop;
            IAsync.dispatch(eventId, code, drop);
            return true;
        }
    }


    /**
    * 新兵试炼任务全部完成领奖励
    * @returns 
    */
    public static reqTrialMissionGetReward(trialId: number): string {
        return ProtoUtils.request(
            E_Proto.TrialMissionGetReward,
            'game.MissionHandler.getTrialCompleteReward',
            {
                id: trialId
            },
            this.respTrialMissionGetReward
        );
    }


    /**
    * 结果
    * @param msg 
    */
    private static respTrialMissionGetReward(code: number, msg: any, eventId: string): boolean {
        if (code === 0) {
            const drop: string = msg.drop;
            IAsync.dispatch(eventId, code, drop);
            return true;
        }
    }


    /**
     * 任务领奖励
     * @returns 
     */
    public static reqMissionGetReward(missionId: number): string {
        return ProtoUtils.request(
            E_Proto.MissionGetReward,
            'game.MissionHandler.getReward',
            {
                id: missionId
            },
            this.respMissionGetReward
        );
    }


    /**
    * 结果
    * @param msg 
    */
    private static respMissionGetReward(code: number, msg: any, eventId: string): boolean {
        if (code === 0) {
            const drop: string = msg.drop;
            IAsync.dispatch(eventId, code, drop);
            return true;
        }
    }


    /**
    * 任务更新活动状态
    * @returns 
    */
    public static reqMissionCheckActivity(openIdList: number[], closeIdList: number[]): string {
        return ProtoUtils.request(
            E_Proto.MissionCheckActivity,
            'game.MissionHandler.updateMissionActivity',
            {
                open_list: openIdList,
                close_list: closeIdList
            },
            this.respMissionCheckActivity
        );
    }


    /**
    * 结果
    * @param msg 
    */
    private static respMissionCheckActivity(code: number, msg: any, eventId: string): boolean {
        if (code === 0) {
            IAsync.dispatch(eventId, code);
            return true;
        }
    }


    /**
     * 任务更新
     * @returns 
     */
    public static reqMissionUpdate(): string {
        return ProtoUtils.request(
            E_Proto.MissionUpdate,
            'game.MissionHandler.updateStatus',
            {
            },
            this.respMissionUpdate
        );
    }


    /**
    * 结果
    * @param msg 
    */
    private static respMissionUpdate(code: number, msg: any, eventId: string): boolean {
        if (code === 0) {
            IAsync.dispatch(eventId, code);
            return true;
        }
    }


    /**
     * 世界boss-排名信息 
     * @param startIndex
     * @param endIndex 
     * @param self 
     * @param count 
     * @returns 
     */
    public static reqWorldBossRank(
        startIndex: number,
        endIndex: number,
        self = true,
        count = true
    ): string {
        return ProtoUtils.request(
            E_Proto.WorldBossRank,
            'game.WorldBossHandler.rank',
            {
                startIndex: startIndex,
                endIndex: endIndex,
                self: self ? 1 : 0,
                count: count ? 1 : 0
            },
            this.respWorldBossRank
        );
    }


    /**
    * 结果
    * @param msg 
    */
    private static respWorldBossRank(code: number, msg: any, eventId: string): boolean {
        if (code === 0) {
            const startIndex = msg.startIndex as number;
            const endIndex = msg.endIndex as number;
            const selfIndex = msg.index as number;
            const allCount = msg.count as number;
            const list: string[] = msg.list;

            const snapshotList: WorldBossSnapshotClient[] = [];
            for (let i = 0, len = list.length; i < len; i++) {
                snapshotList.push(WorldBossSnapshotClient.create(list[i]));
            }

            IAsync.dispatch(eventId, code, startIndex, endIndex, snapshotList, selfIndex, allCount);
            return true;
        }
    }


    /**
    * 世界boss-更新信息
    * @returns 
    */
    public static reqWorldBossUpdateInfo(): string {
        return ProtoUtils.request(
            E_Proto.WorldBossUpdateInfo,
            'game.WorldBossHandler.updateInfo',
            {
            },
            this.respWorldBossUpdateInfo
        );
    }


    /**
    * 结果
    * @param msg 
    */
    private static respWorldBossUpdateInfo(code: number, msg: any, eventId: string): boolean {
        if (code === 0) {
            IAsync.dispatch(eventId, code);
            return true;
        }
    }


    /**
     * 世界boss-创建邮件
     * @returns 
     */
    public static reqWorldBossCreateMail(): string {
        return ProtoUtils.request(
            E_Proto.WorldBossCreaeMail,
            'game.WorldBossHandler.createMail',
            {
            },
            this.respWorldBossCreateMail
        );
    }


    /**
    * 结果
    * @param msg 
    */
    private static respWorldBossCreateMail(code: number, msg: any, eventId: string): boolean {
        if (code === 0) {
            IAsync.dispatch(eventId, code);
            return true;
        }
    }


    /**
    * 设置-使用兑换码
    * @returns 
    */
    public static reqUseExchangeCode(code: string): string {
        return ProtoUtils.request(
            E_Proto.SettingUseExchangeCode,
            'game.SettingHandler.useExchangeCode',
            {
                code: code
            },
            this.respUseExchangeCode
        );
    }


    /**
    * 结果
    * @param msg 
    */
    private static respUseExchangeCode(code: number, msg: any, eventId: string): boolean {
        if (code === 0) {
            const drop: string = msg.drop;
            IAsync.dispatch(eventId, code, drop);
            return true;
        }
    }


    /**
    * 设置-更换头像
    * @returns 
    */
    public static reqSetHeadIcon(iconId: number): string {
        return ProtoUtils.request(
            E_Proto.SettingSetHeadIcon,
            'game.SettingHandler.setHeadIcon',
            {
                icon_id: iconId
            },
            this.respSetHeadIcon
        );
    }


    /**
    * 结果
    * @param msg 
    */
    private static respSetHeadIcon(code: number, msg: any, eventId: string): boolean {
        if (code === 0) {
            const iconId: number = msg.icon_id;
            IAsync.dispatch(eventId, code, iconId);
            return true;
        }
    }


    /**
    * 设置-更名
    * @returns 
    */
    public static reqSetNickname(nickname: string): string {
        return ProtoUtils.request(
            E_Proto.SettingSetName,
            'game.SettingHandler.setName',
            {
                nickname: nickname
            },
            this.respSetNickname
        );
    }


    /**
    * 结果
    * @param msg 
    */
    private static respSetNickname(code: number, msg: any, eventId: string): boolean {
        if (code === 0) {
            const nickname: string = msg.nickname;
            IAsync.dispatch(eventId, code, nickname);
            return true;
        }
    }


    /**
     * 邮件-更新
     * @returns 
     */
    public static reqMailUpdate(): string {
        return ProtoUtils.request(
            E_Proto.MailUpdate,
            'game.MailBoxHandler.update',
            {
            },
            this.respMailUpdate
        );
    }


    /**
    * 结果
    * @param msg 
    */
    private static respMailUpdate(code: number, msg: any, eventId: string): boolean {
        if (code === 0) {
            IAsync.dispatch(eventId, code);
            return true;
        }
    }


    /**
     * 邮件-额外配置表
     * @returns 
     */
    public static reqOriginalMail(configIds: number[]): string {
        return ProtoUtils.request(
            E_Proto.MailConfig,
            'game.MailBoxHandler.mailConfig',
            {
                ids: configIds
            },
            this.respMailConfig
        );
    }


    /**
    * 结果
    * @param msg 
    */
    private static respMailConfig(code: number, msg: any, eventId: string): boolean {
        if (code === 0) {
            // const list: string[] = msg.mails;
            // const mailMap = new HashMap<number, OriginalMail>();
            // for (let i = 0, len = list.length; i < len; i++) {
            //     const mail = OriginalMail.create(list[i]);
            //     mailMap.put(mail.mailId, mail);
            // }
            // IAsync.dispatch(eventId, code, mailMap);
            return true;
        }
    }


    /**
    * 邮件-一键删除
    * @param mailIds 邮件id列表，不传就删除已读 + 无奖励或已领取奖励的所有邮件
    * @returns 
    */
    public static reqMailDelOneKey(mailIds?: number[]): string {
        return ProtoUtils.request(
            E_Proto.MailDelOneKey,
            'game.MailBoxHandler.delOneKey',
            {
                ids: mailIds
            },
            this.respMailDelOneKey
        );
    }


    /**
    * 结果
    * @param msg 
    */
    private static respMailDelOneKey(code: number, msg: any, eventId: string): boolean {
        if (code === 0) {
            const delIds: number[] = msg.ids;
            IAsync.dispatch(eventId, code, delIds);
            return true;
        }
    }


    /**
     * 邮件-一键领取奖励
     * @returns 
     */
    public static reqMailGetRewardOneKey(mailIds?: number[]): string {
        return ProtoUtils.request(
            E_Proto.MailGetRewardOneKey,
            'game.MailBoxHandler.getRewardOneKey',
            {
                ids: mailIds
            },
            this.respMailGetRewardOneKey
        );
    }


    /**
    * 结果
    * @param msg 
    */
    private static respMailGetRewardOneKey(code: number, msg: any, eventId: string): boolean {
        if (code === 0) {
            const drop: string = msg.drop;
            const bagFull: boolean = msg.bagFull === true;
            IAsync.dispatch(eventId, code, drop, bagFull);
            return true;
        }
    }


    /**
    * 邮件-领取奖励
    * @returns 
    */
    public static reqMailGetReward(id: number): string {
        return ProtoUtils.request(
            E_Proto.MailGetReward,
            'game.MailBoxHandler.getReward',
            {
                id: id
            },
            this.respMailGetReward
        );
    }


    /**
    * 结果
    * @param msg 
    */
    private static respMailGetReward(code: number, msg: any, eventId: string): boolean {
        if (code === 0) {
            const drop: string = msg.drop;          //领取的掉落，如果背包满了，部分或者全部会到另一份邮件
            const bagFull: boolean = msg.bagFull;   //背包满了
            const ids: number[] = msg.ids;          //领取的id
            IAsync.dispatch(eventId, code, drop, ids, bagFull);
            return true;
        }
    }


    /**
     * 设置邮件已读
     * @returns 
     */
    public static reqMailRead(id: number): string {
        return ProtoUtils.request(
            E_Proto.MailRead,
            'game.MailBoxHandler.read',
            {
                id: id
            },
            this.respMailRead
        );
    }


    /**
    * 结果
    * @param msg 
    */
    private static respMailRead(code: number, msg: any, eventId: string): boolean {
        if (code === 0) {
            IAsync.dispatch(eventId, code);
            return true;
        }
    }


    /**
     * 试练塔-更新数据
     * @returns 
     */
    public static reqTrialTowerUpdate(): string {
        return ProtoUtils.request(
            E_Proto.TrialTowerUpdate,
            'game.TrialTowerHandler.update',
            {
            },
            this.respTrialTowerUpdate
        );
    }


    /**
    * 结果
    * @param msg 
    */
    private static respTrialTowerUpdate(code: number, msg: any, eventId: string): boolean {
        if (code === 0) {
            IAsync.dispatch(eventId, code);
            return true;
        }
    }


    /**
     * 试练塔-刷新buff
     * @returns 
     */
    public static reqTrialTowerRefreshBuff(): string {
        return ProtoUtils.request(
            E_Proto.TrialTowerRefreshBuff,
            'game.TrialTowerHandler.refreshBuff',
            {
            },
            this.respTrialTowerRefreshBuff
        );
    }


    /**
    * 结果
    * @param msg 
    */
    private static respTrialTowerRefreshBuff(code: number, msg: any, eventId: string): boolean {
        if (code === 0) {
            IAsync.dispatch(eventId, code);
            return true;
        }
    }


    /**
     * 试练塔-每日奖励
     * @returns 
     */
    public static reqTrialTowerDailyReward(): string {
        return ProtoUtils.request(
            E_Proto.TrialTowerGetDailyReward,
            'game.TrialTowerHandler.getDailyReward',
            {
            },
            this.respTrialTowerDailyReward
        );
    }


    /**
    * 结果
    * @param msg 
    */
    private static respTrialTowerDailyReward(code: number, msg: any, eventId: string): boolean {
        if (code === 0) {
            const drop: string = msg.drop;
            IAsync.dispatch(eventId, code, drop);
            return true;
        }
    }


    /**
     * 试练塔-排行榜
     * @param id 
     * @returns 
     */
    public static reqTrialTowerRank(startIndex: number, endIndex: number, selIndex: boolean): string {
        return ProtoUtils.request(
            E_Proto.TrialTowerRank,
            'game.TrialTowerHandler.rank',
            {
                startIndex: startIndex,
                endIndex: endIndex,
                self: selIndex ? 1 : 0
            },
            this.respTrialTowerRank
        );
    }


    /**
    * 结果
    * @param msg 
    */
    private static respTrialTowerRank(code: number, msg: any, eventId: string): boolean {
        if (code === 0) {
            const startIndex: number = msg.startIndex;
            const endIndex: number = msg.endIndex;
            const selfIndex: number = msg.index;
            const strvList: string[] = msg.list;
            const list: TrialTowerSnapshotClient[] = [];

            for (let i = 0; i < strvList.length; i++) {
                list[i] = TrialTowerSnapshotClient.create(strvList[i]);
            }

            IAsync.dispatch(eventId, code, selfIndex, list, startIndex, endIndex);
            return true;
        }
    }


    /**
    * 祝福-升级
    * @param id 
    * @returns 
    */
    public static reqPrayLevelup(id: number): string {
        return ProtoUtils.request(
            E_Proto.PrayLevelup,
            'game.PrayHandler.levelup',
            {
                id: id
            },
            this.respPrayLevelup
        );
    }


    /**
    * 结果
    * @param msg 
    */
    private static respPrayLevelup(code: number, msg: any, eventId: string): boolean {
        if (code === 0) {
            const id: number = msg.id;
            const level: number = msg.level;
            IAsync.dispatch(eventId, code, id, level);
            return true;
        }
        if (code > 0) {
            IAsync.dispatch(eventId, code);
            return true;
        }
    }


    /**
     * 宠物-加锁解锁
     * @param id 
     * @returns 
     */
    public static reqPetLock(petId: number, lock: boolean): string {
        return ProtoUtils.request(
            E_Proto.PetLock,
            'game.PetHandler.lock',
            {
                id: petId,
                lock: lock ? 1 : 0
            },
            this.respPetLock
        );
    }


    /**
    * 结果
    * @param msg 
    */
    private static respPetLock(code: number, msg: any, eventId: string): boolean {
        if (code === 0) {
            const id: number = msg.id;
            const lock = msg.lock === 1;
            IAsync.dispatch(eventId, code, id, lock);
            return true;
        }
    }


    /**
     * 宠物-扩容
     * @param id 
     * @returns 
     */
    public static reqPetBagExtend(): string {
        return ProtoUtils.request(
            E_Proto.PetBagExtend,
            'game.PetHandler.levelUpBag',
            {},
            this.respPetBagExtend
        );
    }


    /**
    * 结果
    * @param msg 
    */
    private static respPetBagExtend(code: number, msg: any, eventId: string): boolean {
        if (code === 0) {
            const level: number = msg.level;
            IAsync.dispatch(eventId, code, level);
            return true;
        }
    }


    /**
     * 宠物-升级
     * @param id 
     * @returns 
     */
    public static reqPetLevelUp(id: number): string {
        return ProtoUtils.request(
            E_Proto.PetLevelUp,
            'game.PetHandler.levelUpPet',
            {
                id: id
            },
            this.respPetLevelUp
        );
    }


    /**
    * 结果
    * @param msg 
    */
    private static respPetLevelUp(code: number, msg: any, eventId: string): boolean {
        if (code === 0) {
            const id: string = msg.id;
            const level: number = msg.level;
            IAsync.dispatch(eventId, code, id, level);
            return true;
        }
    }


    /**
     * 宠物-进阶
     * @param id 
     * @returns 
     */
    public static reqPetEvolution(id: number): string {
        return ProtoUtils.request(
            E_Proto.PetEvolution,
            'game.PetHandler.evolution',
            {
                id: id
            },
            this.respPetEvolution
        );
    }


    /**
    * 结果
    * @param msg 
    */
    private static respPetEvolution(code: number, msg: any, eventId: string): boolean {
        if (code === 0) {
            const id: string = msg.id;
            const level: number = msg.level;
            IAsync.dispatch(eventId, code, id, level);
            return true;
        }
    }


    /**
    * 宠物-觉醒
    * @param id 
    * @returns 
    */
    public static reqPetWake(id: number): string {
        return ProtoUtils.request(
            E_Proto.PetWake,
            'game.PetHandler.wake',
            {
                id: id
            },
            this.resqPetWake
        );
    }


    /**
    * 结果
    * @param msg 
    */
    private static resqPetWake(code: number, msg: any, eventId: string): boolean {
        if (code === 0) {
            const id: string = msg.id;
            const level: number = msg.level;
            IAsync.dispatch(eventId, code, id, level);
            return true;
        }
    }


    /**
    * 宠物-批量分解
    * @param id 
    * @returns 
    */
    public static reqPetBatchDecompose(rare: number): string {
        return ProtoUtils.request(
            E_Proto.PetBatchDecompose,
            'game.PetHandler.batchDecompose',
            {
                rare: rare
            },
            this.respPetBatchDecompose
        );
    }


    /**
    * 结果
    * @param msg 
    */
    private static respPetBatchDecompose(code: number, msg: any, eventId: string): boolean {
        if (code === 0) {
            const ids: number[] = msg.ids;
            const drop: string = msg.drop;
            IAsync.dispatch(eventId, code, ids, drop);
            return true;
        }
    }


    /**
     * 宠物-分解
     * @param id 
     * @returns 
     */
    public static reqPetDecompose(ids: number[]): string {
        return ProtoUtils.request(
            E_Proto.PetDecompose,
            'game.PetHandler.decompose',
            {
                ids: ids
            },
            this.respPetDecompose
        );
    }


    /**
    * 结果
    * @param msg 
    */
    private static respPetDecompose(code: number, msg: any, eventId: string): boolean {
        if (code === 0) {
            const ids: number[] = msg.ids;
            const drop: string = msg.drop;
            IAsync.dispatch(eventId, code, ids, drop);
            return true;
        }
    }


    /**
    * 宠物-下阵
    * @returns 
    */
    public static reqPetOffPos(id: number): string {
        return ProtoUtils.request(
            E_Proto.PetOffPos,
            'game.PetHandler.offPos',
            {
                id: id
            },
            this.respPetOffPos
        );
    }


    /**
    * 结果
    * @param msg 
    */
    private static respPetOffPos(code: number, msg: any, eventId: string): boolean {
        if (code === 0) {
            const id: string = msg.id;
            const pos: number = msg.pos;
            IAsync.dispatch(eventId, code, id, pos);
            return true;
        }
    }


    /**
     * 宠物-上阵
     * @returns 
     */
    public static reqPetOnPos(id: number, pos: number): string {
        return ProtoUtils.request(
            E_Proto.PetOnPos,
            'game.PetHandler.onPos',
            {
                id: id,
                pos: pos
            },
            this.respPetOnPos
        );
    }


    /**
    * 结果
    * @param msg 
    */
    private static respPetOnPos(code: number, msg: any, eventId: string): boolean {
        if (code === 0) {
            const id: string = msg.id;
            const pos: number = msg.pos;
            IAsync.dispatch(eventId, code, id, pos);
            return true;
        }
    }


    /**
     * 共鸣
     * @returns 
     */
    public static reqResonate(): string {
        return ProtoUtils.request(
            E_Proto.Resonate,
            'game.TrainHandler.resonate',
            {},
            this.respResonate
        );
    }


    /**
    * 结果
    * @param msg 
    */
    private static respResonate(code: number, msg: any, eventId: string): boolean {
        if (code === 0) {
            const oldLevel: number = msg.old_level;
            const newLevel: number = msg.new_level;
            IAsync.dispatch(eventId, code, oldLevel, newLevel);
            return true;
        }
    }


    /**
     * 训练
     * @param pos 
     * @param times 
     * @returns 
     */
    public static reqTrain(pos: number, times: number): string {
        return ProtoUtils.request(
            E_Proto.Train,
            'game.TrainHandler.train',
            {
                times: times,
                pos: pos
            },
            this.respTrain
        );
    }


    /**
    * 结果
    * @param msg 
    */
    private static respTrain(code: number, msg: any, eventId: string): boolean {
        if (code === 0) {
            const pos: number = msg.pos;
            const oldLevel: number = msg.old_level;
            const newLevel: number = msg.new_level;
            IAsync.dispatch(eventId, code, pos, oldLevel, newLevel);
            return true;
        }
    }


    /**
    * 抽卡更新
    * @returns 
    */
    public static reqLotteryUpdate(): string {
        return ProtoUtils.request(
            E_Proto.LotteryUpdate,
            'game.LotteryHandler.update',
            {
            },
            this.respLotteryUpdate
        );
    }


    /**
    * 结果
    * @param msg 
    */
    private static respLotteryUpdate(code: number, msg: any, eventId: string): boolean {
        if (code === 0) {
            IAsync.dispatch(eventId, code);
            return true;
        }
    }


    /**
     * 抽卡
     * @param times 
     * @param id 
     * @param costInfo 0-type, 1-itemID,2-itemNum
     * @returns 
     */
    public static reqLottery(times: number, id: number, costInfo: number[]): string {
        return ProtoUtils.request(
            E_Proto.LotteryPlay,
            'game.LotteryHandler.lottery',
            {
                times: times,
                id: id,
                cost_info: costInfo
            },
            this.respLottery
        );
    }


    /**
    * 结果
    * @param msg 
    */
    private static respLottery(code: number, msg: any, eventId: string): boolean {
        if (code === 0) {
            const drop: string = msg.drop;
            const times: number = msg.times;
            const newPetIDs: number[] = msg.newPetIDs;
            const dropIds: number[] = msg.dropIDs;
            IAsync.dispatch(eventId, code, drop, times, newPetIDs, dropIds);
            return true;
        }
    }


    /**
    * 挂机关卡
    * @returns 
    */
    public static reqHangupStage(id: number): string {
        return ProtoUtils.request(
            E_Proto.HangupStage,
            'game.HangupHandler.hangupStage',
            {
                id: id
            },
            this.respHangupStage
        );
    }


    /**
    * 结果
    * @param msg 
    */
    private static respHangupStage(code: number, msg: any, eventId: string): boolean {
        if (code === 0) {
            const id: string = msg.i;
            IAsync.dispatch(eventId, code, id);
            return true;
        }
    }


    /**
     * 主线关卡
     * @returns 
     */
    public static reqMainStage(id: number): string {
        return ProtoUtils.request(
            E_Proto.MainStage,
            'game.HangupHandler.mainStage',
            {
                id: id
            },
            this.respMainStage
        );
    }


    /**
    * 结果
    * @param msg 
    */
    private static respMainStage(code: number, msg: any, eventId: string): boolean {
        if (code === 0) {
            const id: string = msg.i;
            IAsync.dispatch(eventId, code, id);
            return true;
        }
    }


    /**
    * 更新挂机奖励
    * @returns 
    */
    public static reqUpdateHangUpReward(): string {
        return ProtoUtils.request(
            E_Proto.UpdateHangUpReward,
            'game.HangupHandler.updateHangUpReward',
            {
            },
            this.respUpdateHangUpReward
        );
    }


    /**
    * 结果
    * @param msg 
    */
    private static respUpdateHangUpReward(code: number, msg: any, eventId: string): boolean {
        if (code === 0) {
            IAsync.dispatch(eventId, code);
            return true;
        }
    }


    /**
    * 获取挂机奖励
    * @returns 
    */
    public static reqGetHangUpReward(): string {
        return ProtoUtils.request(
            E_Proto.GetHangUpReward,
            'game.HangupHandler.getHangUpReward',
            {
            },
            this.respGetHangUpReward
        );
    }


    /**
    * 结果
    * @param msg 
    */
    private static respGetHangUpReward(code: number, msg: any, eventId: string): boolean {
        if (code === 0) {
            const drop: string = msg.drop;
            IAsync.dispatch(eventId, code, drop);
            return true;
        }
    }


    /**
    * 随机事件-拒绝任务
    * @returns 
    */
    public static reqRandomEventRejectMission(eventId: number): string {
        return ProtoUtils.request(
            E_Proto.RandomEventRejectMission,
            'game.RandomEventHandler.rejectMission',
            {
                event_id: eventId
            },
            this.respRandomEventRejectMission
        );
    }


    /**
    * 结果
    * @param msg 
    */
    private static respRandomEventRejectMission(code: number, msg: any, eventId: string): boolean {
        if (code === 0) {
            const randomEventId: number = msg.event_id;
            IAsync.dispatch(eventId, code, randomEventId);
            return true;
        }
    }


    /**
     * 随机事件-接任务
     * @returns 
     */
    public static reqRandomEventRecvMission(eventId: number): string {
        return ProtoUtils.request(
            E_Proto.RandomEventRecvMission,
            'game.RandomEventHandler.recvMission',
            {
                event_id: eventId
            },
            this.respRandomEventRecvMission
        );
    }


    /**
    * 结果
    * @param msg 
    */
    private static respRandomEventRecvMission(code: number, msg: any, eventId: string): boolean {
        if (code === 0) {
            const randomEventId: number = msg.event_id;
            IAsync.dispatch(eventId, code, randomEventId);
            return true;
        }
    }


    /**
    * 随机事件-玩游戏
    * @returns 
    */
    public static reqRandomEventPlayGame(startTime: number, endTime: number, clickCount: number): string {
        return ProtoUtils.request(
            E_Proto.RandomEventPlayGame,
            'game.RandomEventHandler.playGame',
            {
                start_time: startTime,
                end_time: endTime,
                click_count: clickCount
            },
            this.respRandomEventPlayGame
        );
    }


    /**
    * 结果
    * @param msg 
    */
    private static respRandomEventPlayGame(code: number, msg: any, eventId: string): boolean {
        if (code === 0) {
            const info: any[] = msg.info;
            IAsync.dispatch(eventId, code, info);
            return true;
        }
    }


    /**
     * 随机事件-激活
     * @returns 
     */
    public static reqRandomEventActive(eventId: number): string {
        return ProtoUtils.request(
            E_Proto.RandomEventActive,
            'game.RandomEventHandler.active',
            {
                event_id: eventId
            },
            this.respRandomEventActive
        );
    }


    /**
    * 结果
    * @param msg 
    */
    private static respRandomEventActive(code: number, msg: any, eventId: string): boolean {
        if (code === 0) {
            const info: any[] = msg.info;
            IAsync.dispatch(eventId, code, info);
            return true;
        }
    }


    /**
    * 随机事件-刷新
    * @returns 
    */
    public static reqRandomEventRefresh(): string {
        return ProtoUtils.request(
            E_Proto.RandomEventRefresh,
            'game.RandomEventHandler.refresh',
            {},
            this.respRandomEventRefresh
        );
    }


    /**
    * 结果
    * @param msg 
    */
    private static respRandomEventRefresh(code: number, msg: any, eventId: string): boolean {
        if (code === 0) {
            IAsync.dispatch(eventId, code);
            return true;
        }
    }


    /**
     * 随机事件-更新
     * @returns 
     */
    public static reqRandomEventUpdate(): string {
        return ProtoUtils.request(
            E_Proto.RandomEventUpdate,
            'game.RandomEventHandler.update',
            {},
            this.respRandomEventUpdate
        );
    }


    /**
    * 结果
    * @param msg 
    */
    private static respRandomEventUpdate(code: number, msg: any, eventId: string): boolean {
        if (code === 0) {
            IAsync.dispatch(eventId, code);
            return true;
        }
    }


    /**
    * 获取战斗记录
    * @returns 
    */
    public static reqBattleRecord(battleId: number): string {
        return ProtoUtils.request(
            E_Proto.BattleRecord,
            'battle.ServerBattleHandler.getRecord',
            {
                battle_id: battleId
            },
            this.respBattleRecord
        );
    }


    /**
    * 结果
    * @param msg 
    */
    private static respBattleRecord(code: number, msg: any, eventId: string): boolean {
        if (code === 0) {
            const db: string = msg.db;
            if (db) {
                const content = BattleDatabase.create().parse(db);
                IAsync.dispatch(eventId, code, content);
            }
            else {
                IAsync.dispatch(eventId, code, null);
            }
            return true;
        }
    }


    /**
    * 验证战报
    * @returns 
    */
    public static reqBattleVerify(battleId: number, battle?: Battle): string {

        const param: any = { battle_id: battleId };
        if (battle) {
            param.battle_attrs = battle.getAttribute();
            param.report = battle.report.stringify(true);
            param.record = battle.record.stringify(true);
            param.run_in_client = 1;
        }

        return ProtoUtils.request(
            E_Proto.BattleVerify,
            'battle.ServerBattleHandler.verify',
            param,
            this.respBattleVerity
        );
    }


    /**
    * 请求验证结果
    * @param msg 
    */
    private static respBattleVerity(code: number, msg: any, eventId: string): boolean {
        if (code === 0) {
            const drop: string = msg.drop;
            const r: any = {};

            //竞技场-新纪录
            if (msg.arena_record) {
                r.newRecord = ArenaRecord.create(msg.arena_record);
            }

            IAsync.dispatch(eventId, code, msg.verify_key, drop, r);
            return true;
        }
    }


    /**
    * 快速战斗
    * @param battleId 
    * @returns 
    */
    public static reqBattleQuickFight(
        battleId: number
    ): string {
        return ProtoUtils.request(
            E_Proto.BattleQuickFight,
            'battle.ServerBattleHandler.quickFight',
            {
                battle_id: battleId
            },
            this.respBattleQuickFight
        );
    }


    /**
     * 结果
     */
    private static respBattleQuickFight(code: number, msg: any, eventId: string): boolean {
        if (code === 0) {
            //需要保持跟验证一致
            const drop: string = msg.drop;
            IAsync.dispatch(eventId, code, msg.verify_key, drop);
            return true;
        }
    }


    /**
    * 战斗速度
    * @param battleId 
    * @param speed
    * @returns 
    */
    public static reqBattleSetSpeed(
        battleId: number,
        speed: number
    ): string {
        return ProtoUtils.request(
            E_Proto.BattleSpeed,
            'battle.ServerBattleHandler.setSpeed',
            {
                battle_id: battleId,
                speed: speed
            },
            this.respBattleSetSpeed
        );
    }


    /**
     * 结果
     */
    private static respBattleSetSpeed(code: number, msg: any, eventId: string): boolean {
        if (code === 0) {
            const battleId: number = msg.battle_id;
            const speed: number = msg.speed;
            IAsync.dispatch(eventId, code, battleId, speed);
            return true;
        }
    }


    /**
    * 拉取战斗数据
    * @param battleId 
    * @returns 
    */
    public static reqBattlePullRecord(
        battleId: number,
        startTime: number,
        endTime: number,
    ): string {
        return ProtoUtils.request(
            E_Proto.BattlePullRecord,
            'battle.ServerBattleHandler.pullRecord',
            {
                battle_id: battleId,
                start_time: startTime,
                end_time: endTime
            },
            this.respBattlePullRecord
        );
    }


    /**
     * 结果
     */
    private static respBattlePullRecord(code: number, msg: any, eventId: string): boolean {
        if (code === 0) {
            const battleId: number = msg.battle_id;
            const record = BattleRecords.create().parse(msg.record);
            const maxTime: number = msg.max_time;
            IAsync.dispatch(eventId, code, battleId, record, maxTime);
            return true;
        }
    }


    /**
     * 请求战报
     * @param reportType 
     * @param enemyType
     * @param enemyId 
     * @param replayId
     * @param runInClient
     * @returns 
     */
    public static reqBattleReport(
        reportType: E_BattleReportType,
        enemyType = 0,
        enemyId = 0,
        replayId = 0,
        runInClient = true
    ): string {
        return ProtoUtils.request(
            E_Proto.BattleReport,
            'battle.ServerBattleHandler.report',
            {
                reportType: reportType,
                enemy_type: enemyType,
                enemy_id: enemyId,
                replay_id: replayId,
                run_in_client: runInClient ? 1 : 0
            },
            this.respBattleReport
        );
    }


    /**
     * 请求战报结果
     */
    private static respBattleReport(code: number, msg: any, eventId: string): boolean {
        if (code === 0) {
            const reportType: number = msg.reportType;
            const battleId: number = msg.battle_id;
            const report = BattleReport.create().parse(msg.report);
            let initv: BattleInitValue = null;
            if (!report.runInClient) {
                initv = BattleInitValue.create().parse(msg.initv);
            }
            report.battleId = battleId;
            IAsync.dispatch(eventId, code, reportType, report, msg.record, initv);
            return true;
        }
    }


    /**
     * 使用物品
     * @param itemID 
     * @param useNum 
     * @param dropChooseIDNumList 
     * @returns 
     */
    public static reqUseItem(itemID: number, useNum?: number, dropChooseIDNumList?: number[]): string {
        return ProtoUtils.request(
            E_Proto.ItemUse,
            'game.ItemHandler.use',
            {
                item_id: itemID,
                use_num: useNum,
                sel_list: dropChooseIDNumList
            },
            this.respUseItem
        );
    }


    /**
     * 结果
     * @param code 
     * @param msg 
     * @param eventId 
     * @returns 
     */
    private static respUseItem(code: number, msg: any, eventId: string): boolean {
        if (0 === code) {
            const drop: string = msg.drop;
            IAsync.dispatch(eventId, code, drop);
            return true;
        }
    }


    /**
     * 装备-设置已排序id
     * @param id 
     * @returns 
     */
    public static reqEquipSetSortedID(id: number): string {
        return ProtoUtils.request(
            E_Proto.EquipSetSortedID,
            'game.EquipHandler.setSortedID',
            {
                id: id
            },
            this.respEquipSetSortedID
        );
    }


    /**
     * 结果
     * @param code 
     * @param msg 
     * @param eventId 
     * @returns 
     */
    private static respEquipSetSortedID(code: number, msg: any, eventId: string): boolean {
        if (0 === code) {
            const id: number = msg.id;
            IAsync.dispatch(eventId, code, id);
            return true;
        }
    }


    /**
     * 装备-升级
     * @param equipID 
     * @returns 
     */
    public static reqEquipLevelup(ids: number[]): string {
        return ProtoUtils.request(
            E_Proto.EquipLevelup,
            'game.EquipHandler.levelup',
            {
                equip_list: ids
            },
            this.respEquipLevelup
        );
    }


    /**
     * 结果
     * @param code 
     * @param msg 
     * @param eventId 
     * @returns 
     */
    private static respEquipLevelup(code: number, msg: any, eventId: string): boolean {
        if (0 === code) {
            const drop: string = msg.drop;
            const success: boolean = msg.success;
            IAsync.dispatch(eventId, code, drop, success);
            return true;
        }

        //1-品质不足
        //2-等级不足
        //3-所选装备品质不一致
        //4-所选装备等级不一致
        //5-装备个数错误 < 2 or > 4
        //6-装备穿戴中
    }


    /**
   * 装备-转化
   * @param equipID 
   * @returns 
   */
    public static reqEquipChange(equipID: number): string {
        return ProtoUtils.request(
            E_Proto.EquipChange,
            'game.EquipHandler.change',
            {
                equip_id: equipID
            },
            this.respEquipChange
        );
    }


    /**
     * 结果
     * @param code 
     * @param msg 
     * @param eventId 
     * @returns 
     */
    private static respEquipChange(code: number, msg: any, eventId: string): boolean {
        if (0 === code) {
            const drop: string = msg.drop;
            IAsync.dispatch(eventId, code, drop);
            return true;
        }

        //1-品质不足
        //2-等级不足
    }


    /**
    * 装备-分解
    * @param equipID 
    * @returns 
    */
    public static reqEquipSmelt(equipIDs: number[]): string {
        return ProtoUtils.request(
            E_Proto.EquipSmelt,
            'game.EquipHandler.smelt',
            {
                ids: equipIDs
            },
            this.respEquipSmelt
        );
    }


    /**
     * 结果
     * @param code 
     * @param msg 
     * @param eventId 
     * @returns 
     */
    private static respEquipSmelt(code: number, msg: any, eventId: string): boolean {
        if (0 === code) {
            const drop: string = msg.drop;
            IAsync.dispatch(eventId, code, drop);
            return true;
        }
    }


    /**
     * 装备-萃取
     * @param equipID 
     * @returns 
     */
    public static reqEquipExtract(equipID: number): string {
        return ProtoUtils.request(
            E_Proto.EquipExtract,
            'game.EquipHandler.extract',
            {
                equip_id: equipID
            },
            this.respEquipExtract
        );
    }


    /**
     * 结果
     * @param code 
     * @param msg 
     * @param eventId 
     * @returns 
     */
    private static respEquipExtract(code: number, msg: any, eventId: string): boolean {
        if (0 === code) {
            const id = msg.i;
            const rune = msg.rune;
            IAsync.dispatch(eventId, code, id, rune);
            return true;
        }
    }


    /**
    * 装备-强化
    * @param equipID 
    * @returns 
    */
    public static reqEquipStrengthen(equipID: number): string {
        return ProtoUtils.request(
            E_Proto.EquipStrengthen,
            'game.EquipHandler.strengthen',
            {
                equip_id: equipID
            },
            this.respEquipStrengthen
        );
    }


    /**
     * 结果
     * @param code 
     * @param msg 
     * @param eventId 
     */
    private static respEquipStrengthen(code: number, msg: any, eventId: string): boolean {
        if (0 === code) {
            const id = msg.i;
            const lv = msg.lv;
            const ov = msg.ov;
            IAsync.dispatch(eventId, code, id, lv, ov);
            return true;
        }
    }


    /**
    * 装备-洗练
    * @param equipID 
    * @returns 
    */
    public static reqEquipRecast(equipID: number): string {
        return ProtoUtils.request(
            E_Proto.EquipRecast,
            'game.EquipHandler.recast',
            {
                equip_id: equipID
            },
            this.respEquipRecast
        );
    }


    /**
     * 结果
     * @param code 
     * @param msg 
     * @param eventId 
     * @returns 
     */
    private static respEquipRecast(code: number, msg: any, eventId: string): boolean {
        if (code === 0) {
            IAsync.dispatch(eventId, code, msg.i);
            return true;
        }
    }


    /**
     * 装备-重铸
     * @param equipID 
     * @returns 
     */
    public static reqEquipReforge(equipID: number): string {
        return ProtoUtils.request(
            E_Proto.EquipReforge,
            'game.EquipHandler.reforge',
            {
                equip_id: equipID
            },
            this.respEquipReforge
        );
    }


    /**
     * 结果
     * @param code 
     * @param msg 
     * @param eventId 
     * @returns 
     */
    private static respEquipReforge(code: number, msg: any, eventId: string): boolean {
        if (code === 0) {
            IAsync.dispatch(eventId, code, msg.i);
            return true;
        }
    }


    /**
     * 脱装备
     * @param equipID 
     * @returns 
     */
    public static reqRemoveEquip(equipID: number): string {
        return ProtoUtils.request(
            E_Proto.EquipRemove,
            'game.EquipHandler.remove',
            {
                equip_id: equipID
            },
            this.respRemoveEquip
        );
    }


    /**
     * 结果
     * @param code 
     * @param msg 
     * @param eventId 
     * @returns 
     */
    private static respRemoveEquip(code: number, msg: any, eventId: string): boolean {
        if (code === 0) {
            IAsync.dispatch(eventId, code, msg.i);
            return true;
        }
    }


    /**
     * 穿装备
     * @param equipID 
     * @returns 
     */
    public static reqWearEquip(equipID: number): string {
        return ProtoUtils.request(
            E_Proto.EquipWear,
            'game.EquipHandler.wear',
            {
                equip_id: equipID
            },
            this.respWearEquip
        );
    }


    /**
     * 结果
     * @param code 
     * @param msg 
     * @param eventId 
     */
    private static respWearEquip(code: number, msg: any, eventId: string): boolean {
        if (code === 0) {
            IAsync.dispatch(eventId, code, msg.i, msg.io);
            return true;
        }
    }


    /**
    * 断线重连
    * @returns 
    */
    public static reqRelogin(token: string): string {
        return ProtoUtils.request(
            E_Proto.ReLogin,
            'connector.entryHandler.reLogin',
            {
                token: token
            },
            this.respRelogin
        );
    }


    /**
     * 结果
     * @param code 
     * @param msg 
     * @param eventId 
     */
    private static respRelogin(code: number, msg: any, eventId: string): boolean {
        if (code === 0) {
            const playerInfo: string = msg.m;
            const player = Player.create(playerInfo);
            IAsync.dispatch(eventId, code, player);
            return true;
        }
    }


    /**
     * 载入角色信息
     * @returns 
     */
    public static reqReloadPlayer(): string {
        return ProtoUtils.request(
            E_Proto.ReloadPlayer,
            'game.PlayerHandler.reload',
            {
            },
            this.respReloadPlayer
        );
    }


    /**
     * 结果
     * @param code 
     * @param msg 
     * @param eventId 
     */
    private static respReloadPlayer(code: number, msg: any, eventId: string): boolean {
        if (code === 0) {
            const playerInfo: string = msg.player;
            const player = Player.create(playerInfo);
            IAsync.dispatch(eventId, code, player);
            return true;
        }
    }


    /**
     * 登陆游戏
     * @param playerId 
     * @param nickName 
     * @param userID 
     * @returns 
     */
    public static reqLoginGame(playerId: number, nickName: string, userID: number): string {
        return ProtoUtils.request(
            E_Proto.LoginGame,
            'connector.entryHandler.loginGame',
            {
                player_id: playerId,
                nick_name: nickName,
                user_id: userID
            },
            this.respLoginGame
        );
    }


    /**
     * 结果
     * @param code 
     * @param msg 
     * @param eventId 
     */
    private static respLoginGame(code: number, msg: any, eventId: string): boolean {
        if (code === 0) {
            const pmsg: string = msg.m;
            const player = Player.create(pmsg);
            IAsync.dispatch(eventId, code, player);

            // const byte = Byte.createFromPool();
            // player.toBytes(byte);
            // console.warn('玩家数据长度：' + Math.round(pmsg.length / 1024) + ' : ' + Math.round(byte.pos / 1024));

            // const tp = player.clone();
            // const oldLen = tp.equipManager.getEquipKeys().length;
            // tp.equipManager.clearEquipMap();
            // const tl = tp.stringify(true).length;
            // console.log(playerInfo);
            // console.log('\n\n长度：' + playerInfo.length + ', ' + tl + ', ' + oldLen + ', ' + Math.round((playerInfo.length - tl) / oldLen));

            // const byte = Byte.createFromPool();
            // player.toBytes(byte);
            // console.log(playerInfo.length + ', ' + byte.pos);
            // Byte.recoverToPool(byte);

            this.reqServerTime();

            return true;
        }
    }


    /**
     * 创建角色
     * @param userId 
     * @param serverId 
     * @param nickName
     */
    public static reqCreateRole(userId: number, serverId: number, nickName: string): string {
        return ProtoUtils.request(
            E_Proto.CreateRole,
            'connector.entryHandler.createRole',
            {
                user_id: userId,
                server_id: serverId,
                nick_name: nickName
            },
            this.respCreateRole
        );
    }


    /**
     * 结果
     * @param code 
     * @param msg 
     * @param eventId 
     * @returns 
     */
    private static respCreateRole(code: number, msg: any, eventId: string): boolean {
        if (code === 0) {
            const playerID = msg.m[0];
            const nickname = msg.m[1];
            IAsync.dispatch(eventId, code, playerID, nickname);
            return true;
        }
    }


    /**
     * 角色列表
     * @param userID 
     * @returns 
     */
    public static reqGetRoleList(userID: number): string {
        return ProtoUtils.request(
            E_Proto.GetRoleList,
            'connector.entryHandler.roleList',
            {
                user_id: userID
            },
            this.respGetRoleList
        );
    }


    /**
     * 结果
     * @param code 
     * @param msg 
     * @param eventId 
     * @returns 
     */
    private static respGetRoleList(code: number, msg: any, eventId: string): boolean {
        if (code === 0) {
            const roleListStr: string = msg.m[0];
            const servers: string[] = msg.m[1];

            const roleList = RoleList.create(roleListStr);
            const sl = [];
            for (let i = 0, len = servers.length; i < len; i++) {
                // sl[i] = SDServer.createEmpty().load(servers[i]);
            }

            IAsync.dispatch(eventId, code, roleList, sl);

            return true;
        }
    }


    /**
     * 登陆
     * @param account 
     * @param password 
     * @param register 
     * @param channel 
     * @returns 
     */
    public static reqLogin(account: string, password: string, register = E_RegisterType.Login, channel = ''): string {
        return ProtoUtils.request(
            E_Proto.Login,
            'connector.entryHandler.login',
            {
                account: account,
                password: password,
                channel: channel,
                register: register
            },
            this.respLogin
        );
    }


    /**
     * 结果
     * @param code 
     * @param msg 
     * @param eventId 
     */
    private static respLogin(code: number, msg: any, eventId: string): boolean {
        if (code === 0) {
            const userID = msg.m;
            IAsync.dispatch(eventId, msg.c, userID);
            return true;
        }
    }


    /**
     * 请求服务器时间
     * @returns 
     */
    private static reqServerTime(): string {
        const time = ITimer.getClientTime();
        return ProtoUtils.request(
            E_Proto.GetServerTime,
            'game.Other.getServerTime',
            {
                time: time
            },
            this.respServerTime
        );
    }


    /**
     * 结果
     * @param code 
     * @param msg 
     * @param eventId 
     */
    private static respServerTime(code: number, msg: any, eventId: string): boolean {
        if (code === 0) {
            ITimer.setServerTime(msg.t, msg.ct);
            IAsync.dispatch(eventId, code);
            return true;
        }
    }

    //////////////////////////////////////////////////////



    /**事件id缓存 */
    private static EVENT_IDS: string[] = null;

    /**初始化 */
    public static init(): void {
        if (!this.EVENT_IDS) {
            const ids = this.EVENT_IDS = [];
            for (let i = 0, len = E_Proto.EnumCount; i < len; i++) {
                ids[i] = 'event_id_proto_type_' + i;
            }
        }
    }

    /**
     * 获取事件id
     * @param type 
     * @returns 
     */
    public static getEventID(type: E_Proto): string {
        return this.EVENT_IDS[type];
    }
}

