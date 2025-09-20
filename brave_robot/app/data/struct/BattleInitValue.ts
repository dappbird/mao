import { Byte } from '../../api/io/Byte';
import { HashMap } from '../../api/struct/HashMap';
import { BattleActorInitValue } from './BattleActorInitValue';
import { ITimer } from '../../api/timer/ITimer';
import { IAsync } from '../../api/event/IAsync';
import { MathUtils } from '../../api/math/MathUtils';



/**战斗初始值属性枚举*/
export const enum E_BattleInitValue {
	/**开始时间*/
	START_TIME = 0,
	/**各个角色初始值*/
	INIT = 1,
	/**枚举数量*/
	EnumCount = 2
}


/**战斗初始值*/
export class BattleInitValue {
	/**事件ID*/
	public static readonly EVENT_ID = 'STRUCT_DATA_BATTLE_INIT_VALUE_EVENT_ID';
	/**整体更新事件ID（部分只需要监听整体变化）*/
	public static readonly TOTAL_EVENT_ID = 'STRUCT_DATA_BATTLE_INIT_VALUE_TOTAL_EVENT_ID';
	/**缓存池*/
	private static POOL: BattleInitValue[] = [];

	/**创建入口*/
	public static create(json?: string): BattleInitValue {
		const c = this.POOL.pop() || new BattleInitValue();
		c._destroyed = false;
		c.resetProperty();
		if (json) {
			c.parse(json);
		}
		return c;
	}


	/**已释放*/
	protected _destroyed = false;
	/**开始时间 (long)*/
	protected _startTime: number;
	/**各个角色初始值*/
	protected _init: HashMap<number, BattleActorInitValue> = null;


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
		if (BattleInitValue.POOL.indexOf(this) === -1) {
			BattleInitValue.POOL.push(this);
		}
	}

	/**开始时间*/
	public get startTime() {
		return this._startTime;
	}


	/**开始时间*/
	public set startTime(v: number) {
		this._startTime = v;
	}


	/**设置各个角色初始值*/
	public putInit(k: number, v: BattleActorInitValue): BattleActorInitValue {
		const ov = this._init.put(k, v);
		return ov;
	}


	/**获取各个角色初始值*/
	public getInit(k: number) {
		return this._init.get(k);
	}


	/**删除各个角色初始值*/
	public removeInit(k: number, autoDestroy = false): BattleActorInitValue {
		const ov = this._init.remove(k);
		if (autoDestroy && ov) {
			ov.destroy();
		}
		return ov;
	}


	/**获取各个角色初始值映射表-键值(外部改变将导致出错，只能用于遍历)*/
	public getInitKeys(): number[] {
		return this._init.getKeys();
	}


	/**获取各个角色初始值映射表-值(外部改变将导致出错，只能用于遍历)*/
	public getInitValues(): BattleActorInitValue[] {
		return this._init.getValues();
	}


	/**清空各个角色初始值映射表*/
	public clearInitMap(autoDestroy = false): void {
		const ks = this._init.getKeys();
		for (let i = ks.length - 1; i >= 0; i--) {
			this.removeInit(ks[i], autoDestroy);
		}
	}



	/**通过枚举获取值*/
	public getV(k: E_BattleInitValue): any {
		switch (k) {
			case E_BattleInitValue.START_TIME: return this._startTime;
			case E_BattleInitValue.INIT: return this._init;
			default: return null;
		}
	}


	/**通过枚举设置值*/
	public setV(k: E_BattleInitValue, v: any): void {
		switch (k) {
			case E_BattleInitValue.START_TIME: this._startTime = v; break;
			case E_BattleInitValue.INIT: this._init = v; break;
			default: break;
		}
	}


	/**初始化*/
	public resetProperty(fromDestroy = false): void {
		//开始时间
		this._startTime = 0;
		//各个角色初始值
		if (this._init) {
			const list = this._init.getValues();
			for (let i = 0, len = list.length; i < len; i++) {
				list[i].destroy();
			}
			this._init.clear();
		}
		else {
			this._init = new HashMap<number, BattleActorInitValue>();
		}
	}


	/**序列化*/
	public stringify(toString: boolean): string | any {
		const json: any = {};
		if (this._startTime) {
			json.startTime = this._startTime;
		}
		if (this._init.size() > 0) {
			const ks = this._init.getKeys();
			const vs = this._init.getValues();
			const list: string[] = [];
			for (let i = 0, len = vs.length; i < len; i++) {
				list[i] = vs[i].stringify(false);
			}
			json.init = [ks, list];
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
		if (json.startTime) {
			this._startTime = json.startTime;
		}
		if (json.init) {
			const ks: number[] = json.init[0] || (json.init.getKeys ? json.init.getKeys() : null);	//对象可能是json或者结构体
			const vs: string[] = json.init[1] || (json.init.getValues ? json.init.getValues() : null);
			if (ks && vs && ks.length === vs.length) {
				for (let i = 0, len = vs.length; i < len; i++) {
					this._init.put(ks[i], BattleActorInitValue.create(vs[i]));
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
		byte.writeLongNumber(this._startTime);
		//各个角色初始值
		{
			const ks = this._init.getKeys();
			const vs = this._init.getValues();
			const len = ks.length;
			byte.writeUint16(len);
			for (let i = 0; i < len; i++) {
				byte.writeUint16(ks[i]);
				vs[i].toBytes(byte);
			}
		}
	}


	/**反序列化-二进制*/
	public fromBytes(byte: Byte): this {
		this.resetProperty();
		if (!byte) {
			return;
		}
		this._startTime = byte.readLongNumber();
		//各个角色初始值
		{
			const len = byte.readUint16();
			for (let i = 0; i < len; i++) {
				const k = byte.readUint16();
				const v = BattleActorInitValue.create();
				v.fromBytes(byte);
				this._init.put(k, v);
			}
		}
		return this;
	}


	/**克隆*/
	public clone(): BattleInitValue {
		const byte = Byte.createFromPool();
		this.toBytes(byte);
		byte.pos = 0;
		const clonev = BattleInitValue.create().fromBytes(byte);
		Byte.recoverToPool(byte);
		return clonev;
	}


	/**处理更新*/
	public processUpdate(jsonv: string): void {
		if (!jsonv) {
			return;
		}

		const eventID = BattleInitValue.EVENT_ID;
		const us = JSON.parse(jsonv);

		for (let i = 0, len = us.length; i < len;) {
			const idx = us[i];
			//开始时间
			if (idx === E_BattleInitValue.START_TIME) {
				const oldv = this._startTime;
				this._startTime = us[i + 1];
				IAsync.dispatch(eventID, idx, this._startTime, oldv);
				i += 2;
				continue;
			}

			//各个角色初始值
			if (idx === E_BattleInitValue.INIT) {
				const k: number = us[i + 1];
				const ctrl: number = us[i + 2];
				if (ctrl === 0) {
					const oldv = this.removeInit(k);
					if (oldv) {
						oldv.destroy()
					}
				}
				else if (ctrl === 1) {
					const newv = BattleActorInitValue.create(us[i + 3]);
					const oldv = this.putInit(k, newv);
					if (oldv) {
						oldv.destroy()
					}
				}
				else {
					const curv = this.getInit(k);
					if (curv) {
						curv.processUpdate(us[i + 3]);
					}
					else {
						console.error('BattleInitValue BattleActorInitValue is not exist when update! k = ' + k);
					}
				}
				IAsync.dispatch(eventID, idx, k, ctrl);
				i += ctrl === 0 ? 3 : 4;
				continue;
			}

			console.error('[Struct Data] can not find enum in BattleInitValue with idx = ' + idx + ', version maybe wrong.')
		}

		//全更事件
		ITimer.callLater(this, this.dispatchTotalUpdate);
	}


	/**比对不一致结果*/
	public getCompareInfo(other: BattleInitValue): string {
		if (!other) {
			return null;
		}

		const updates: any[] = [];

		if (this._startTime !== other._startTime) {
			updates.push(E_BattleInitValue.START_TIME, this._startTime);
		}

		//各个角色初始值
		{
			const idx = E_BattleInitValue.INIT;
			const ks1 = this._init.getKeys();
			const ks2 = other._init.getKeys();
			const rs = MathUtils.intersectSortedArray(ks1, ks2);
			if (rs[0].length > 0) {
				const list = rs[0];
				for (let i = 0, len = list.length; i < len; i++) {
					const k = list[i];
					const newv = this.getInit(k);
					const oldv = other.getInit(k);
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
					const newv = this.getInit(k);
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

		const jsonv = updates.length === 0 ? null : JSON.stringify(updates);
		return jsonv;
	}


	/**全部更新*/
	protected dispatchTotalUpdate(): void {
		IAsync.dispatch(BattleInitValue.TOTAL_EVENT_ID, this.getV(0));
	}

}
