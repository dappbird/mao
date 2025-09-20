import { Application, BackendSession } from "pinus";
import { ITimer } from "../../../api/timer/ITimer";
import { E_TimeConfig } from "../../../data/defs/com/E_TimeConfig";
import { E_DropFromType } from "../../../data/defs/item/E_DropFromType";
import { E_MsgCode } from "../../../data/defs/proto/E_MsgCode";
import { E_RandomEventGlobal } from "../../../data/defs/random_event/E_RandomEventGlobal";
import { E_RandomEventStatus } from "../../../data/defs/random_event/E_RandomEventStatus";
import { E_RandomEventType } from "../../../data/defs/random_event/E_RandomEventType";
import { CDItem } from "../../../data/excel/CDItem";
import { CDRandomEvent } from "../../../data/excel/CDRandomEvent";
import { CDRandomEventGlobal } from "../../../data/excel/CDRandomEventGlobal";
import { SDDrop } from "../../../data/server/SDDrop";
import { SDHandUp } from "../../../data/server/SDHangUp";
import { SDItem } from "../../../data/server/SDItem";
import { SDPlayer } from "../../../data/server/SDPlayer";
import { SDRandomEvent } from "../../../data/server/SDRandomEvent";
import { DropContent } from "../../../data/struct/DropContent";
import { Player } from "../../../data/struct/Player";
import { ExceptionUtils } from "../../../utils/ExceptionUtils";


export default function (app: Application) {
  return new RandomEventHandler(app);
}


/**
 * 随机事件
 */
export class RandomEventHandler {

  public constructor(private app: Application) {
  }


  /**
  *更新
  * @param msg 
  * @param session 
  * @returns 
  */
  public async update(msg: any, session: BackendSession) {
    return await SDPlayer.lockSelfProcess(this.app, session, (player: Player) => {
      SDRandomEvent.processEvents(player, ITimer.getServerTime());
      return {
        c: 0
      };
    });
  }


  /**
  * 刷新
  * @param msg 
  * @param session 
  * @returns 
  */
  public async refresh(msg: any, session: BackendSession) {
    //物品配置
    const itemID = CDRandomEventGlobal.getData(E_RandomEventGlobal.RefreshItemID).value;
    const itemConfig = CDItem.getData(itemID);
    if (!itemConfig) {
      return ExceptionUtils.addMsgErrorInfo({
        c: E_MsgCode.ItemConfigNotFind,
        i: itemID
      });
    }

    //
    return await SDPlayer.lockSelfProcess(this.app, session, (player: Player) => {
      //道具数量
      const useNum = 20;
      const count = player.getItemNum(itemID);
      if (count < useNum) {
        return ExceptionUtils.addMsgErrorInfo({
          c: E_MsgCode.ItemNotEnough,
          i: itemID,
          have: count,
          need: useNum
        });
      }

      const nowTime = ITimer.getServerTime();
      SDItem.updateItemNum(player, itemID, -useNum, nowTime);
      SDRandomEvent.refreshAllPosEvent(player, ITimer.getServerTime());

      //返回成功
      return {
        c: 0
      };
    });
  }


  /**
  * 激活
  * @param msg 
  * @param session 
  * @returns 
  */
  public async active(msg: any, session: BackendSession) {

    const eventId: number = msg.event_id;

    return await SDPlayer.lockSelfProcess(this.app, session, (player: Player) => {
      const nowTime = ITimer.getServerTime();
      
      SDRandomEvent.processEvents(player, nowTime);

      const r = SDRandomEvent.setEventActive(player, eventId, nowTime);
      if (r > 0) {
        return ExceptionUtils.addMsgErrorInfo({
          c: r,
          i: eventId
        });
      }

      const info = SDRandomEvent.activeEventInfo;

      //返回成功
      return {
        c: 0,
        info: info
      };
    });
  }


  /**
   * 玩游戏
   * @param msg 
   * @param session 
   */
  public async playGame(msg: any, session: BackendSession) {

    const startTime: number = msg.start_time;
    const endTime: number = msg.end_time;
    const clickCount: number = msg.click_count || 0;

    if (clickCount === 0) {
      return {
        c: 0
      };
    }

    //
    const eachMin = E_TimeConfig.Second / 20;  //人每秒最多可点击次数
    const pass = endTime - startTime;
    if (clickCount * eachMin < pass) {
      return {
        c: E_MsgCode.RandomEventGameCanNotSoFast
      }
    }

    return await SDPlayer.lockSelfProcess(this.app, session, (player: Player) => {

      const nowTime = ITimer.getServerTime();
      SDRandomEvent.processEvents(player, nowTime);

      const list = SDRandomEvent.getEventListByType(player, E_RandomEventType.Game, []);
      const hangupDrop = SDHandUp.getHandUpReward(player, E_TimeConfig.Minute, 0);
      const dc = hangupDrop.copyToDropContent(player);
      hangupDrop.destroy();

      const dropDc = DropContent.create();

      for (let i = list.length - 1; i >= 0; i--) {
        const config = CDRandomEvent.getData(list[i].configId);
        if (!config) {
          continue;
        }

        const hangupNum = dc.getItem(config.param_1);
        if (hangupNum <= 0) {
          continue;
        }

        const addv = Math.floor(hangupNum * clickCount * config.param_2 / 10000);
        if (addv <= 0) {
          continue;
        }
        const oldv = dropDc.getItem(config.param_1);
        dropDc.putItem(config.param_1, oldv + addv);
      }

      dc.destroy();

      const drop = SDDrop.create().addFromDropContent(player, dropDc, true);
      const dropInfo = SDDrop.giveDropToPlayer(player, drop, E_DropFromType.RandomEventGame);

      //返回成功
      return {
        c: 0,
        drop: dropInfo
      };
    });
  }


  /**
   * 拒绝任务
   * @param msg 
   * @param session 
   */
  public async rejectMission(msg: any, session: BackendSession) {

    const eventId: number = msg.event_id;

    return await SDPlayer.lockSelfProcess(this.app, session, (player: Player) => {

      const nowTime = ITimer.getServerTime();
      SDRandomEvent.processEvents(player, nowTime);

      const event = player.randomEvent.getEvent(eventId);
      if (!event) {
        return ExceptionUtils.addMsgErrorInfo({
          c: E_MsgCode.RandomEventNotFound,
          i: eventId
        });
      }

      if (event.status !== E_RandomEventStatus.Active) {
        return ExceptionUtils.addMsgErrorInfo({
          c: E_MsgCode.RandomEventNotActive,
          i: eventId
        });
      }

      SDRandomEvent.rejectRandomMission(player, event, nowTime);

      //返回成功
      return {
        c: 0,
        event_id: eventId
      };
    });
  }


  /**
  * 领取任务
  * @param msg 
  * @param session 
  */
  public async recvMission(msg: any, session: BackendSession) {

    const eventId: number = msg.event_id;

    return await SDPlayer.lockSelfProcess(this.app, session, (player: Player) => {

      const nowTime = ITimer.getServerTime();
      SDRandomEvent.processEvents(player, nowTime);

      const event = player.randomEvent.getEvent(eventId);
      if (!event) {
        return ExceptionUtils.addMsgErrorInfo({
          c: E_MsgCode.RandomEventNotFound,
          i: eventId
        });
      }

      if (event.status !== E_RandomEventStatus.Active) {
        return ExceptionUtils.addMsgErrorInfo({
          c: E_MsgCode.RandomEventNotActive,
          i: eventId
        });
      }

      if (player.randomEvent.randomMission.eventId === eventId) {
        return ExceptionUtils.addMsgErrorInfo({
          c: E_MsgCode.RandomEventMissionRecved,
          i: eventId
        });
      }

      SDRandomEvent.recvRandomMission(player, event, nowTime);

      //返回成功
      return {
        c: 0,
        event_id: eventId
      };
    });
  }

}