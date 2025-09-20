import { Byte } from '../../api/io/Byte';
import { HashMap } from '../../api/struct/HashMap';
import { RandomEventItem } from './RandomEventItem';
import { RandomEventStage } from './RandomEventStage';
import { RandomEventMission } from './RandomEventMission';
import { MathUtils } from '../../api/math/MathUtils';



/**随机事件管理属性枚举*/
export const enum E_RandomEvent {
	/**快刷次数*/
	QUICK_REFRESH_COUNT,
	/**慢刷次数*/
	SLOW_REFRESH_COUNT,
	/**位置1的事件id*/
	POS_1_EVENT_ID,
	/**位置2的事件id*/
	POS_2_EVENT_ID,
	/**位置3的事件id*/
	POS_3_EVENT_ID,
	/**上次快速刷新自增时间*/
	QUICK_AUTO_ADD_TIME,
	/**上次检查时间*/
	LAST_CHECK_TIME,
	/**下次检查时间*/
	NEXT_CHECK_TIME,
	/**日常数量*/
	DAILY_COUNT,
	/**事件表*/
	EVENT,
	/**关卡事件信息*/
	STAGE_INFO,
	/**随机任务*/
	RANDOM_MISSION,
	/**枚举数量*/
	EnumCount
}


/**随机事件管理*/
export class RandomEvent {
	/**缓存池*/
	private static POOL: RandomEvent[] = [];

	/**创建入口*/
	public static create(json?: string): RandomEvent {
		const c = this.POOL.pop() || new RandomEvent();
		c._destroyed = false;
		c.resetProperty();
		if (json) {
			c.parse(json);
		}
		return c;
	}


	/**已释放*/
	protected _destroyed = false;
	/**快刷次数 (uint16)*/
	protected _quickRefreshCount: number;
	/**慢刷次数 (uint16)*/
	protected _slowRefreshCount: number;
	/**位置1的事件id (uint32)*/
	protected _pos1EventId: number;
	/**位置2的事件id (uint32)*/
	protected _pos2EventId: number;
	/**位置3的事件id (uint32)*/
	protected _pos3EventId: number;
	/**上次快速刷新自增时间 (long)*/
	protected _quickAutoAddTime: number;
	/**上次检查时间 (long)*/
	protected _lastCheckTime: number;
	/**下次检查时间 (long)*/
	protected _nextCheckTime: number;
	/**日常数量 (uint32, uint16)*/
	protected _dailyCount: HashMap<number, number> = null;
	/**事件表*/
	protected _event: HashMap<number, RandomEventItem> = null;
	/**关卡事件信息*/
	protected _stageInfo: RandomEventStage = null;
	/**随机任务*/
	protected _randomMission: RandomEventMission = null;


	/**构建函数-私有，防止外部创建*/
	private constructor() {
	}


	/**释放*/
	public destroy(): void {
		if (this._destroyed) {
			return;
		}
		this._destroyed = true;
		this.resetProperty(true);
		if (RandomEvent.POOL.indexOf(this) === -1) {
			RandomEvent.POOL.push(this);
		}
	}

	/**快刷次数*/
	public get quickRefreshCount() {
		return this._quickRefreshCount;
	}


	/**快刷次数*/
	public set quickRefreshCount(v: number) {
		this._quickRefreshCount = v;
	}


	/**慢刷次数*/
	public get slowRefreshCount() {
		return this._slowRefreshCount;
	}


	/**慢刷次数*/
	public set slowRefreshCount(v: number) {
		this._slowRefreshCount = v;
	}


	/**位置1的事件id*/
	public get pos1EventId() {
		return this._pos1EventId;
	}


	/**位置1的事件id*/
	public set pos1EventId(v: number) {
		this._pos1EventId = v;
	}


	/**位置2的事件id*/
	public get pos2EventId() {
		return this._pos2EventId;
	}


	/**位置2的事件id*/
	public set pos2EventId(v: number) {
		this._pos2EventId = v;
	}


	/**位置3的事件id*/
	public get pos3EventId() {
		return this._pos3EventId;
	}


	/**位置3的事件id*/
	public set pos3EventId(v: number) {
		this._pos3EventId = v;
	}


	/**上次快速刷新自增时间*/
	public get quickAutoAddTime() {
		return this._quickAutoAddTime;
	}


	/**上次快速刷新自增时间*/
	public set quickAutoAddTime(v: number) {
		this._quickAutoAddTime = v;
	}


	/**上次检查时间*/
	public get lastCheckTime() {
		return this._lastCheckTime;
	}


	/**上次检查时间*/
	public set lastCheckTime(v: number) {
		this._lastCheckTime = v;
	}


	/**下次检查时间*/
	public get nextCheckTime() {
		return this._nextCheckTime;
	}


	/**下次检查时间*/
	public set nextCheckTime(v: number) {
		this._nextCheckTime = v;
	}


	/**设置日常数量*/
	public putDailyCount(k: number, v: number): number {
		const ov = this._dailyCount.put(k, v);
		return ov || 0;
	}


	/**获取日常数量*/
	public getDailyCount(k: number) {
		return this._dailyCount.get(k) || 0;
	}


	/**删除日常数量*/
	public removeDailyCount(k: number): number {
		const ov = this._dailyCount.remove(k);
		return ov || 0;
	}


	/**获取日常数量映射表-键值(外部改变将导致出错，只能用于遍历)*/
	public getDailyCountKeys(): number[] {
		return this._dailyCount.getKeys();
	}


	/**获取日常数量映射表-值(外部改变将导致出错，只能用于遍历)*/
	public getDailyCountValues(): number[] {
		return this._dailyCount.getValues();
	}


	/**清空日常数量映射表*/
	public clearDailyCountMap(): void {
		this._dailyCount.clear();
	}


	/**设置事件表*/
	public putEvent(k: number, v: RandomEventItem): RandomEventItem {
		const ov = this._event.put(k, v);
		return ov;
	}


	/**获取事件表*/
	public getEvent(k: number) {
		return this._event.get(k);
	}


	/**删除事件表*/
	public removeEvent(k: number, autoDestroy = false): RandomEventItem {
		const ov = this._event.remove(k);
		if (autoDestroy && ov) {
			ov.destroy();
		}
		return ov;
	}


	/**获取事件表映射表-键值(外部改变将导致出错，只能用于遍历)*/
	public getEventKeys(): number[] {
		return this._event.getKeys();
	}


	/**获取事件表映射表-值(外部改变将导致出错，只能用于遍历)*/
	public getEventValues(): RandomEventItem[] {
		return this._event.getValues();
	}


	/**清空事件表映射表*/
	public clearEventMap(autoDestroy = false): void {
		const ks = this._event.getKeys();
		for (let i = ks.length - 1; i >= 0; i--) {
			this.removeEvent(ks[i], autoDestroy);
		}
	}


	/**关卡事件信息*/
	public get stageInfo() {
		return this._stageInfo;
	}


	/**随机任务*/
	public get randomMission() {
		return this._randomMission;
	}



	/**通过枚举获取值*/
	public getV(k: E_RandomEvent): any {
		switch (k) {
			case E_RandomEvent.QUICK_REFRESH_COUNT: return this._quickRefreshCount;
			case E_RandomEvent.SLOW_REFRESH_COUNT: return this._slowRefreshCount;
			case E_RandomEvent.POS_1_EVENT_ID: return this._pos1EventId;
			case E_RandomEvent.POS_2_EVENT_ID: return this._pos2EventId;
			case E_RandomEvent.POS_3_EVENT_ID: return this._pos3EventId;
			case E_RandomEvent.QUICK_AUTO_ADD_TIME: return this._quickAutoAddTime;
			case E_RandomEvent.LAST_CHECK_TIME: return this._lastCheckTime;
			case E_RandomEvent.NEXT_CHECK_TIME: return this._nextCheckTime;
			case E_RandomEvent.DAILY_COUNT: return this._dailyCount;
			case E_RandomEvent.EVENT: return this._event;
			case E_RandomEvent.STAGE_INFO: return this._stageInfo;
			case E_RandomEvent.RANDOM_MISSION: return this._randomMission;
			default: return null;
		}
	}


	/**通过枚举设置值*/
	public setV(k: E_RandomEvent, v: any): void {
		switch (k) {
			case E_RandomEvent.QUICK_REFRESH_COUNT: this._quickRefreshCount = v; break;
			case E_RandomEvent.SLOW_REFRESH_COUNT: this._slowRefreshCount = v; break;
			case E_RandomEvent.POS_1_EVENT_ID: this._pos1EventId = v; break;
			case E_RandomEvent.POS_2_EVENT_ID: this._pos2EventId = v; break;
			case E_RandomEvent.POS_3_EVENT_ID: this._pos3EventId = v; break;
			case E_RandomEvent.QUICK_AUTO_ADD_TIME: this._quickAutoAddTime = v; break;
			case E_RandomEvent.LAST_CHECK_TIME: this._lastCheckTime = v; break;
			case E_RandomEvent.NEXT_CHECK_TIME: this._nextCheckTime = v; break;
			case E_RandomEvent.DAILY_COUNT: this._dailyCount = v; break;
			case E_RandomEvent.EVENT: this._event = v; break;
			case E_RandomEvent.STAGE_INFO: this._stageInfo = v; break;
			case E_RandomEvent.RANDOM_MISSION: this._randomMission = v; break;
			default: break;
		}
	}


	/**初始化*/
	public resetProperty(fromDestroy = false): void {
		//快刷次数
		this._quickRefreshCount = 0;
		//慢刷次数
		this._slowRefreshCount = 0;
		//位置1的事件id
		this._pos1EventId = 0;
		//位置2的事件id
		this._pos2EventId = 0;
		//位置3的事件id
		this._pos3EventId = 0;
		//上次快速刷新自增时间
		this._quickAutoAddTime = 0;
		//上次检查时间
		this._lastCheckTime = 0;
		//下次检查时间
		this._nextCheckTime = 0;
		//日常数量
		if (this._dailyCount) {
			this._dailyCount.clear();
		}
		else {
			this._dailyCount = new HashMap<number, number>();
		}
		//事件表
		if (this._event) {
			const list = this._event.getValues();
			for (let i = 0, len = list.length; i < len; i++) {
				list[i].destroy();
			}
			this._event.clear();
		}
		else {
			this._event = new HashMap<number, RandomEventItem>();
		}
		//关卡事件信息
		if (this._stageInfo) {
			this._stageInfo.destroy();
			this._stageInfo = null;
		}
		if (!fromDestroy) {
			this._stageInfo = RandomEventStage.create();
		}
		//随机任务
		if (this._randomMission) {
			this._randomMission.destroy();
			this._randomMission = null;
		}
		if (!fromDestroy) {
			this._randomMission = RandomEventMission.create();
		}
	}


	/**序列化*/
	public stringify(toString: boolean): string | any {
		const json: any = {};
		if (this._quickRefreshCount) {
			json.quickRefreshCount = this._quickRefreshCount;
		}
		if (this._slowRefreshCount) {
			json.slowRefreshCount = this._slowRefreshCount;
		}
		if (this._pos1EventId) {
			json.pos1EventId = this._pos1EventId;
		}
		if (this._pos2EventId) {
			json.pos2EventId = this._pos2EventId;
		}
		if (this._pos3EventId) {
			json.pos3EventId = this._pos3EventId;
		}
		if (this._quickAutoAddTime) {
			json.quickAutoAddTime = this._quickAutoAddTime;
		}
		if (this._lastCheckTime) {
			json.lastCheckTime = this._lastCheckTime;
		}
		if (this._nextCheckTime) {
			json.nextCheckTime = this._nextCheckTime;
		}
		if (this._dailyCount.size() > 0) {
			const ks = this._dailyCount.getKeys();
			const vs = this._dailyCount.getValues();
			json.dailyCount = [ks, vs];
		}
		if (this._event.size() > 0) {
			const ks = this._event.getKeys();
			const vs = this._event.getValues();
			const list: string[] = [];
			for (let i = 0, len = vs.length; i < len; i++) {
				list[i] = vs[i].stringify(false);
			}
			json.event = [ks, list];
		}
		if (this._stageInfo) {
			json.stageInfo = this._stageInfo.stringify(false);
		}
		if (this._randomMission) {
			json.randomMission = this._randomMission.stringify(false);
		}

		return toString ? JSON.stringify(json) : json;
	}


	/**反序列化*/
	public parse(jsonv: string | any): this {
		this.resetProperty();
		if (!jsonv) {
			return this;
		}
		const json = typeof (jsonv) === 'string' ? JSON.parse(jsonv) : jsonv;
		if (json.quickRefreshCount) {
			this._quickRefreshCount = json.quickRefreshCount;
		}
		if (json.slowRefreshCount) {
			this._slowRefreshCount = json.slowRefreshCount;
		}
		if (json.pos1EventId) {
			this._pos1EventId = json.pos1EventId;
		}
		if (json.pos2EventId) {
			this._pos2EventId = json.pos2EventId;
		}
		if (json.pos3EventId) {
			this._pos3EventId = json.pos3EventId;
		}
		if (json.quickAutoAddTime) {
			this._quickAutoAddTime = json.quickAutoAddTime;
		}
		if (json.lastCheckTime) {
			this._lastCheckTime = json.lastCheckTime;
		}
		if (json.nextCheckTime) {
			this._nextCheckTime = json.nextCheckTime;
		}
		if (json.dailyCount) {
			const ks: number[] = json.dailyCount[0];
			const vs: number[] = json.dailyCount[1];
			if (ks && vs && ks.length === vs.length) {	//json
				this._dailyCount.setKeyAndValueList(ks, vs);
			}
			else if (json.dailyCount.getKeys && json.dailyCount.getValues) {	//结构体
				const ks2 = json.dailyCount.getKeys();
				const vs2 = json.dailyCount.getValues();
				if (ks2 && vs2 && ks2.length === vs2.length) {
					for (let i = 0, len = vs2.length; i < len; i++) {
						this._dailyCount.put(ks2[i], vs2[i]);	//重新添加，防止数据公用后被释放导致bug
					}
				}
			}
		}
		if (json.event) {
			const ks: number[] = json.event[0] || (json.event.getKeys ? json.event.getKeys() : null);	//对象可能是json或者结构体
			const vs: string[] = json.event[1] || (json.event.getValues ? json.event.getValues() : null);
			if (ks && vs && ks.length === vs.length) {
				for (let i = 0, len = vs.length; i < len; i++) {
					this._event.put(ks[i], RandomEventItem.create(vs[i]));
				}
			}
		}
		if (json.stageInfo) {
			this._stageInfo.destroy();
			this._stageInfo = RandomEventStage.create(json.stageInfo);
		}
		if (json.randomMission) {
			this._randomMission.destroy();
			this._randomMission = RandomEventMission.create(json.randomMission);
		}
		return this;
	}


	/**序列化-二进制*/
	public toBytes(byte: Byte): void {
		if (!byte) {
			return;
		}
		byte.writeUint16(this._quickRefreshCount);
		byte.writeUint16(this._slowRefreshCount);
		byte.writeUint32(this._pos1EventId);
		byte.writeUint32(this._pos2EventId);
		byte.writeUint32(this._pos3EventId);
		byte.writeLongNumber(this._quickAutoAddTime);
		byte.writeLongNumber(this._lastCheckTime);
		byte.writeLongNumber(this._nextCheckTime);
		//日常数量
		{
			const ks = this._dailyCount.getKeys();
			const vs = this._dailyCount.getValues();
			const len = ks.length;
			byte.writeUint16(len);
			for (let i = 0; i < len; i++) {
				byte.writeUint32(ks[i]);
				byte.writeUint16(vs[i]);
			}
		}
		//事件表
		{
			const ks = this._event.getKeys();
			const vs = this._event.getValues();
			const len = ks.length;
			byte.writeUint16(len);
			for (let i = 0; i < len; i++) {
				byte.writeUint32(ks[i]);
				vs[i].toBytes(byte);
			}
		}
		this._stageInfo.toBytes(byte);
		this._randomMission.toBytes(byte);
	}


	/**反序列化-二进制*/
	public fromBytes(byte: Byte): this {
		this.resetProperty();
		if (!byte) {
			return;
		}
		this._quickRefreshCount = byte.readUint16();
		this._slowRefreshCount = byte.readUint16();
		this._pos1EventId = byte.readUint32();
		this._pos2EventId = byte.readUint32();
		this._pos3EventId = byte.readUint32();
		this._quickAutoAddTime = byte.readLongNumber();
		this._lastCheckTime = byte.readLongNumber();
		this._nextCheckTime = byte.readLongNumber();
		//日常数量
		{
			const len = byte.readUint16();
			for (let i = 0; i < len; i++) {
				const k = byte.readUint32();
				const v = byte.readUint16();
				this._dailyCount.put(k, v);
			}
		}
		//事件表
		{
			const len = byte.readUint16();
			for (let i = 0; i < len; i++) {
				const k = byte.readUint32();
				const v = RandomEventItem.create();
				v.fromBytes(byte);
				this._event.put(k, v);
			}
		}
		this._stageInfo.fromBytes(byte);
		this._randomMission.fromBytes(byte);
		return this;
	}


	/**克隆*/
	public clone(): RandomEvent {
		const byte = Byte.createFromPool();
		this.toBytes(byte);
		byte.pos = 0;
		const clonev = RandomEvent.create().fromBytes(byte);
		Byte.recoverToPool(byte);
		return clonev;
	}


	/**比对不一致结果*/
	public getCompareInfo(other: RandomEvent): string {
		if (!other) {
			return null;
		}

		const updates: any[] = [];

		if (this._quickRefreshCount !== other._quickRefreshCount) {
			updates.push(E_RandomEvent.QUICK_REFRESH_COUNT, this._quickRefreshCount);
		}
		if (this._slowRefreshCount !== other._slowRefreshCount) {
			updates.push(E_RandomEvent.SLOW_REFRESH_COUNT, this._slowRefreshCount);
		}
		if (this._pos1EventId !== other._pos1EventId) {
			updates.push(E_RandomEvent.POS_1_EVENT_ID, this._pos1EventId);
		}
		if (this._pos2EventId !== other._pos2EventId) {
			updates.push(E_RandomEvent.POS_2_EVENT_ID, this._pos2EventId);
		}
		if (this._pos3EventId !== other._pos3EventId) {
			updates.push(E_RandomEvent.POS_3_EVENT_ID, this._pos3EventId);
		}
		if (this._nextCheckTime !== other._nextCheckTime) {
			updates.push(E_RandomEvent.NEXT_CHECK_TIME, this._nextCheckTime);
		}

		//事件表
		{
			const idx = E_RandomEvent.EVENT;
			const ks1 = this._event.getKeys();
			const ks2 = other._event.getKeys();
			const rs = MathUtils.intersectSortedArray(ks1, ks2);
			if (rs[0].length > 0) {
				const list = rs[0];
				for (let i = 0, len = list.length; i < len; i++) {
					const k = list[i];
					const newv = this.getEvent(k);
					const oldv = other.getEvent(k);
					const ui = newv.getCompareInfo(oldv);
					if (ui && ui.length > 0) {
						updates.push(idx, k, 2, ui);
					}
				}
			}
			if (rs[1].length > 0) {
				const list = rs[1];
				for (let i = 0, len = list.length; i < len; i++) {
					const k = list[i];
					const newv = this.getEvent(k);
					updates.push(idx, k, 1, newv.stringify(false));
				}
			}
			if (rs[2].length > 0) {
				const list = rs[2];
				for (let i = 0, len = list.length; i < len; i++) {
					updates.push(idx, list[i], 0);
				}
			}
		}
		//关卡事件信息
		{
			const ui = this._stageInfo.getCompareInfo(other._stageInfo);
			if (ui && ui.length > 0) {
				updates.push(E_RandomEvent.STAGE_INFO, ui);
			}
		}
		//随机任务
		{
			const ui = this._randomMission.getCompareInfo(other._randomMission);
			if (ui && ui.length > 0) {
				updates.push(E_RandomEvent.RANDOM_MISSION, ui);
			}
		}

		const jsonv = updates.length === 0 ? null : JSON.stringify(updates);
		return jsonv;
	}

}
