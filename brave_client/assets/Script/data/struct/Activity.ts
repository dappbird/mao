import { Byte } from '../../api/io/Byte';
import { HashMap } from '../../api/struct/HashMap';
import { ITimer } from '../../api/timer/ITimer';
import { IAsync } from '../../api/event/IAsync';
import { MathUtils } from '../../api/math/MathUtils';



/**活动属性枚举*/
export const enum E_Activity {
	/**已触发的条件活动 <activityID, triggerTime>（E_ActivityTimeType.SpecifyConditions）*/
	CONDITION_TRIGGER = 0,
	/**状态变更时间*/
	STATUS_UPDATE_TIME = 1,
	/**开启*/
	OPEN = 2,
	/**枚举数量*/
	EnumCount = 3
}


/**活动*/
export class Activity {
	/**事件ID*/
	public static readonly EVENT_ID = 'STRUCT_DATA_ACTIVITY_EVENT_ID';
	/**整体更新事件ID（部分只需要监听整体变化）*/
	public static readonly TOTAL_EVENT_ID = 'STRUCT_DATA_ACTIVITY_TOTAL_EVENT_ID';
	/**缓存池*/
	private static POOL: Activity[] = [];

	/**创建入口*/
	public static create(json?: string): Activity {
		const c = this.POOL.pop() || new Activity();
		c._destroyed = false;
		c.resetProperty();
		if (json) {
			c.parse(json);
		}
		return c;
	}


	/**已释放*/
	protected _destroyed = false;
	/**已触发的条件活动 <activityID, triggerTime>（E_ActivityTimeType.SpecifyConditions） (uint32, long)*/
	protected _conditionTrigger: HashMap<number, number> = null;
	/**状态变更时间 (uint32, long)*/
	protected _statusUpdateTime: HashMap<number, number> = null;
	/**开启 (uint32, uint8)*/
	protected _open: HashMap<number, number> = null;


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
		if (Activity.POOL.indexOf(this) === -1) {
			Activity.POOL.push(this);
		}
	}

	/**设置已触发的条件活动 <activityID, triggerTime>（E_ActivityTimeType.SpecifyConditions）*/
	public putConditionTrigger(k: number, v: number): number {
		const ov = this._conditionTrigger.put(k, v);
		return ov || 0;
	}


	/**获取已触发的条件活动 <activityID, triggerTime>（E_ActivityTimeType.SpecifyConditions）*/
	public getConditionTrigger(k: number) {
		return this._conditionTrigger.get(k) || 0;
	}


	/**删除已触发的条件活动 <activityID, triggerTime>（E_ActivityTimeType.SpecifyConditions）*/
	public removeConditionTrigger(k: number): number {
		const ov = this._conditionTrigger.remove(k);
		return ov || 0;
	}


	/**获取已触发的条件活动 <activityID, triggerTime>（E_ActivityTimeType.SpecifyConditions）映射表-键值(外部改变将导致出错，只能用于遍历)*/
	public getConditionTriggerKeys(): number[] {
		return this._conditionTrigger.getKeys();
	}


	/**获取已触发的条件活动 <activityID, triggerTime>（E_ActivityTimeType.SpecifyConditions）映射表-值(外部改变将导致出错，只能用于遍历)*/
	public getConditionTriggerValues(): number[] {
		return this._conditionTrigger.getValues();
	}


	/**清空已触发的条件活动 <activityID, triggerTime>（E_ActivityTimeType.SpecifyConditions）映射表*/
	public clearConditionTriggerMap(): void {
		this._conditionTrigger.clear();
	}


	/**设置状态变更时间*/
	public putStatusUpdateTime(k: number, v: number): number {
		const ov = this._statusUpdateTime.put(k, v);
		return ov || 0;
	}


	/**获取状态变更时间*/
	public getStatusUpdateTime(k: number) {
		return this._statusUpdateTime.get(k) || 0;
	}


	/**删除状态变更时间*/
	public removeStatusUpdateTime(k: number): number {
		const ov = this._statusUpdateTime.remove(k);
		return ov || 0;
	}


	/**获取状态变更时间映射表-键值(外部改变将导致出错，只能用于遍历)*/
	public getStatusUpdateTimeKeys(): number[] {
		return this._statusUpdateTime.getKeys();
	}


	/**获取状态变更时间映射表-值(外部改变将导致出错，只能用于遍历)*/
	public getStatusUpdateTimeValues(): number[] {
		return this._statusUpdateTime.getValues();
	}


	/**清空状态变更时间映射表*/
	public clearStatusUpdateTimeMap(): void {
		this._statusUpdateTime.clear();
	}


	/**设置开启*/
	public putOpen(k: number, v: number): number {
		const ov = this._open.put(k, v);
		return ov || 0;
	}


	/**获取开启*/
	public getOpen(k: number) {
		return this._open.get(k) || 0;
	}


	/**删除开启*/
	public removeOpen(k: number): number {
		const ov = this._open.remove(k);
		return ov || 0;
	}


	/**获取开启映射表-键值(外部改变将导致出错，只能用于遍历)*/
	public getOpenKeys(): number[] {
		return this._open.getKeys();
	}


	/**获取开启映射表-值(外部改变将导致出错，只能用于遍历)*/
	public getOpenValues(): number[] {
		return this._open.getValues();
	}


	/**清空开启映射表*/
	public clearOpenMap(): void {
		this._open.clear();
	}



	/**通过枚举获取值*/
	public getV(k: E_Activity): any {
		switch (k) {
			case E_Activity.CONDITION_TRIGGER: return this._conditionTrigger;
			case E_Activity.STATUS_UPDATE_TIME: return this._statusUpdateTime;
			case E_Activity.OPEN: return this._open;
			default: return null;
		}
	}


	/**通过枚举设置值*/
	public setV(k: E_Activity, v: any): void {
		switch (k) {
			case E_Activity.CONDITION_TRIGGER: this._conditionTrigger = v; break;
			case E_Activity.STATUS_UPDATE_TIME: this._statusUpdateTime = v; break;
			case E_Activity.OPEN: this._open = v; break;
			default: break;
		}
	}


	/**初始化*/
	public resetProperty(fromDestroy = false): void {
		//已触发的条件活动 <activityID, triggerTime>（E_ActivityTimeType.SpecifyConditions）
		if (this._conditionTrigger) {
			this._conditionTrigger.clear();
		}
		else {
			this._conditionTrigger = new HashMap<number, number>();
		}
		//状态变更时间
		if (this._statusUpdateTime) {
			this._statusUpdateTime.clear();
		}
		else {
			this._statusUpdateTime = new HashMap<number, number>();
		}
		//开启
		if (this._open) {
			this._open.clear();
		}
		else {
			this._open = new HashMap<number, number>();
		}
	}


	/**序列化*/
	public stringify(toString: boolean): string | any {
		const json: any = {};
		if (this._conditionTrigger.size() > 0) {
			const ks = this._conditionTrigger.getKeys();
			const vs = this._conditionTrigger.getValues();
			json.conditionTrigger = [ks, vs];
		}
		if (this._statusUpdateTime.size() > 0) {
			const ks = this._statusUpdateTime.getKeys();
			const vs = this._statusUpdateTime.getValues();
			json.statusUpdateTime = [ks, vs];
		}
		if (this._open.size() > 0) {
			const ks = this._open.getKeys();
			const vs = this._open.getValues();
			json.open = [ks, vs];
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
		if (json.conditionTrigger) {
			const ks: number[] = json.conditionTrigger[0];
			const vs: number[] = json.conditionTrigger[1];
			if (ks && vs && ks.length === vs.length) {	//json
				this._conditionTrigger.setKeyAndValueList(ks, vs);
			}
			else if (json.conditionTrigger.getKeys && json.conditionTrigger.getValues) {	//结构体
				const ks2 = json.conditionTrigger.getKeys();
				const vs2 = json.conditionTrigger.getValues();
				if (ks2 && vs2 && ks2.length === vs2.length) {
					for (let i = 0, len = vs2.length; i < len; i++) {
						this._conditionTrigger.put(ks2[i], vs2[i]);	//重新添加，防止数据公用后被释放导致bug
					}
				}
			}
		}
		if (json.statusUpdateTime) {
			const ks: number[] = json.statusUpdateTime[0];
			const vs: number[] = json.statusUpdateTime[1];
			if (ks && vs && ks.length === vs.length) {	//json
				this._statusUpdateTime.setKeyAndValueList(ks, vs);
			}
			else if (json.statusUpdateTime.getKeys && json.statusUpdateTime.getValues) {	//结构体
				const ks2 = json.statusUpdateTime.getKeys();
				const vs2 = json.statusUpdateTime.getValues();
				if (ks2 && vs2 && ks2.length === vs2.length) {
					for (let i = 0, len = vs2.length; i < len; i++) {
						this._statusUpdateTime.put(ks2[i], vs2[i]);	//重新添加，防止数据公用后被释放导致bug
					}
				}
			}
		}
		if (json.open) {
			const ks: number[] = json.open[0];
			const vs: number[] = json.open[1];
			if (ks && vs && ks.length === vs.length) {	//json
				this._open.setKeyAndValueList(ks, vs);
			}
			else if (json.open.getKeys && json.open.getValues) {	//结构体
				const ks2 = json.open.getKeys();
				const vs2 = json.open.getValues();
				if (ks2 && vs2 && ks2.length === vs2.length) {
					for (let i = 0, len = vs2.length; i < len; i++) {
						this._open.put(ks2[i], vs2[i]);	//重新添加，防止数据公用后被释放导致bug
					}
				}
			}
		}
		return this;
	}


	/**序列化-二进制*/
	public toBytes(byte: Byte): void {
		if (!byte) {
			return;
		}
		//已触发的条件活动 <activityID, triggerTime>（E_ActivityTimeType.SpecifyConditions）
		{
			const ks = this._conditionTrigger.getKeys();
			const vs = this._conditionTrigger.getValues();
			const len = ks.length;
			byte.writeUint16(len);
			for (let i = 0; i < len; i++) {
				byte.writeUint32(ks[i]);
				byte.writeLongNumber(vs[i]);
			}
		}
		//状态变更时间
		{
			const ks = this._statusUpdateTime.getKeys();
			const vs = this._statusUpdateTime.getValues();
			const len = ks.length;
			byte.writeUint16(len);
			for (let i = 0; i < len; i++) {
				byte.writeUint32(ks[i]);
				byte.writeLongNumber(vs[i]);
			}
		}
		//开启
		{
			const ks = this._open.getKeys();
			const vs = this._open.getValues();
			const len = ks.length;
			byte.writeUint16(len);
			for (let i = 0; i < len; i++) {
				byte.writeUint32(ks[i]);
				byte.writeUint8(vs[i]);
			}
		}
	}


	/**反序列化-二进制*/
	public fromBytes(byte: Byte): this {
		this.resetProperty();
		if (!byte) {
			return;
		}
		//已触发的条件活动 <activityID, triggerTime>（E_ActivityTimeType.SpecifyConditions）
		{
			const len = byte.readUint16();
			for (let i = 0; i < len; i++) {
				const k = byte.readUint32();
				const v = byte.readLongNumber();
				this._conditionTrigger.put(k, v);
			}
		}
		//状态变更时间
		{
			const len = byte.readUint16();
			for (let i = 0; i < len; i++) {
				const k = byte.readUint32();
				const v = byte.readLongNumber();
				this._statusUpdateTime.put(k, v);
			}
		}
		//开启
		{
			const len = byte.readUint16();
			for (let i = 0; i < len; i++) {
				const k = byte.readUint32();
				const v = byte.readUint8();
				this._open.put(k, v);
			}
		}
		return this;
	}


	/**克隆*/
	public clone(): Activity {
		const byte = Byte.createFromPool();
		this.toBytes(byte);
		byte.pos = 0;
		const clonev = Activity.create().fromBytes(byte);
		Byte.recoverToPool(byte);
		return clonev;
	}


	/**处理更新*/
	public processUpdate(jsonv: string): void {
		if (!jsonv) {
			return;
		}

		const eventID = Activity.EVENT_ID;
		const us = JSON.parse(jsonv);

		for (let i = 0, len = us.length; i < len;) {
			const idx = us[i];

			//已触发的条件活动 <activityID, triggerTime>（E_ActivityTimeType.SpecifyConditions）
			if (idx === E_Activity.CONDITION_TRIGGER) {
				const k: number = us[i + 1];
				const newv :number = us[i + 2];
				const oldv = this.putConditionTrigger(k, newv);
				IAsync.dispatch(eventID, idx, k, newv, oldv);
				i += 3;
				continue;
			}

			//状态变更时间
			if (idx === E_Activity.STATUS_UPDATE_TIME) {
				const k: number = us[i + 1];
				const newv :number = us[i + 2];
				const oldv = this.putStatusUpdateTime(k, newv);
				IAsync.dispatch(eventID, idx, k, newv, oldv);
				i += 3;
				continue;
			}

			//开启
			if (idx === E_Activity.OPEN) {
				const k: number = us[i + 1];
				const newv :number = us[i + 2];
				const oldv = this.putOpen(k, newv);
				IAsync.dispatch(eventID, idx, k, newv, oldv);
				i += 3;
				continue;
			}

			console.error('[Struct Data] can not find enum in Activity with idx = ' + idx + ', version maybe wrong.')
		}

		//全更事件
		ITimer.callLater(this, this.dispatchTotalUpdate);
	}


	/**比对不一致结果*/
	public getCompareInfo(other: Activity): string {
		if (!other) {
			return null;
		}

		const updates: any[] = [];


		//已触发的条件活动 <activityID, triggerTime>（E_ActivityTimeType.SpecifyConditions）
		{
			const idx = E_Activity.CONDITION_TRIGGER;
			const ks1 = this._conditionTrigger.getKeys();
			const ks2 = other._conditionTrigger.getKeys();
			const vs1 = this._conditionTrigger.getValues();
			const vs2 = other._conditionTrigger.getValues();
			const rs = MathUtils.intersectSortedArray(ks1, ks2, vs1, vs2);
			if (rs[0].length > 0) {
				const list = rs[0];
				for (let i = 0, len = list.length; i < len; i++) {
					const k = list[i];
					const newv = this.getConditionTrigger(k);
					updates.push(idx, k, newv);
				}
			}
			if (rs[1].length > 0) {
				const list = rs[1];
				for (let i = 0, len = list.length; i < len; i++) {
					const k = list[i];
					const newv = this.getConditionTrigger(k);
					updates.push(idx, k, newv);
				}
			}
			if (rs[2].length > 0) {
				const list = rs[2];
				for (let i = 0, len = list.length; i < len; i++) {
					updates.push(idx, list[i], 0);
				}
			}
		}

		//状态变更时间
		{
			const idx = E_Activity.STATUS_UPDATE_TIME;
			const ks1 = this._statusUpdateTime.getKeys();
			const ks2 = other._statusUpdateTime.getKeys();
			const vs1 = this._statusUpdateTime.getValues();
			const vs2 = other._statusUpdateTime.getValues();
			const rs = MathUtils.intersectSortedArray(ks1, ks2, vs1, vs2);
			if (rs[0].length > 0) {
				const list = rs[0];
				for (let i = 0, len = list.length; i < len; i++) {
					const k = list[i];
					const newv = this.getStatusUpdateTime(k);
					updates.push(idx, k, newv);
				}
			}
			if (rs[1].length > 0) {
				const list = rs[1];
				for (let i = 0, len = list.length; i < len; i++) {
					const k = list[i];
					const newv = this.getStatusUpdateTime(k);
					updates.push(idx, k, newv);
				}
			}
			if (rs[2].length > 0) {
				const list = rs[2];
				for (let i = 0, len = list.length; i < len; i++) {
					updates.push(idx, list[i], 0);
				}
			}
		}

		//开启
		{
			const idx = E_Activity.OPEN;
			const ks1 = this._open.getKeys();
			const ks2 = other._open.getKeys();
			const vs1 = this._open.getValues();
			const vs2 = other._open.getValues();
			const rs = MathUtils.intersectSortedArray(ks1, ks2, vs1, vs2);
			if (rs[0].length > 0) {
				const list = rs[0];
				for (let i = 0, len = list.length; i < len; i++) {
					const k = list[i];
					const newv = this.getOpen(k);
					updates.push(idx, k, newv);
				}
			}
			if (rs[1].length > 0) {
				const list = rs[1];
				for (let i = 0, len = list.length; i < len; i++) {
					const k = list[i];
					const newv = this.getOpen(k);
					updates.push(idx, k, newv);
				}
			}
			if (rs[2].length > 0) {
				const list = rs[2];
				for (let i = 0, len = list.length; i < len; i++) {
					updates.push(idx, list[i], 0);
				}
			}
		}

		const jsonv = updates.length === 0 ? null : JSON.stringify(updates);
		return jsonv;
	}


	/**全部更新*/
	protected dispatchTotalUpdate(): void {
		IAsync.dispatch(Activity.TOTAL_EVENT_ID, this.getV(0));
	}

}
