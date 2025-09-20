import { Byte } from '../../api/io/Byte';
import { HashMap } from '../../api/struct/HashMap';
import { BattleReportRole } from './BattleReportRole';
import { ITimer } from '../../api/timer/ITimer';
import { IAsync } from '../../api/event/IAsync';
import { MathUtils } from '../../api/math/MathUtils';



/**战报阵容属性枚举*/
export const enum E_BattleReportCamp {
	/**阵营*/
	CAMP = 0,
	/**buff*/
	BUFF = 1,
	/**角色*/
	ROLE = 2,
	/**枚举数量*/
	EnumCount = 3
}


/**战报阵容*/
export class BattleReportCamp {
	/**事件ID*/
	public static readonly EVENT_ID = 'STRUCT_DATA_BATTLE_REPORT_CAMP_EVENT_ID';
	/**整体更新事件ID（部分只需要监听整体变化）*/
	public static readonly TOTAL_EVENT_ID = 'STRUCT_DATA_BATTLE_REPORT_CAMP_TOTAL_EVENT_ID';
	/**缓存池*/
	private static POOL: BattleReportCamp[] = [];

	/**创建入口*/
	public static create(json?: string): BattleReportCamp {
		const c = this.POOL.pop() || new BattleReportCamp();
		c._destroyed = false;
		c.resetProperty();
		if (json) {
			c.parse(json);
		}
		return c;
	}


	/**已释放*/
	protected _destroyed = false;
	/**阵营 (uint8)*/
	protected _camp: number;
	/**buff (uint32)*/
	protected _buff: number[] = [];
	/**角色*/
	protected _role: HashMap<number, BattleReportRole> = null;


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
		if (BattleReportCamp.POOL.indexOf(this) === -1) {
			BattleReportCamp.POOL.push(this);
		}
	}

	/**阵营*/
	public get camp() {
		return this._camp;
	}


	/**阵营*/
	public set camp(v: number) {
		this._camp = v;
	}


	/**增加buff*/
	public addBuff(v: number): void {
		if (this._buff.indexOf(v) === -1) {
			this._buff.push(v);
		}
	}

	/**删除buff*/
	public removeBuff(v: number): void {
		const idx = this._buff.indexOf(v);
		if (idx >= 0) {
			this._buff.splice(idx, 1);
		}
	}

	/**获取buff列表*/
	public getBuffList(): number[] {
		return this._buff;
	}

	/**设置角色*/
	public putRole(k: number, v: BattleReportRole): BattleReportRole {
		const ov = this._role.put(k, v);
		return ov;
	}


	/**获取角色*/
	public getRole(k: number) {
		return this._role.get(k);
	}


	/**删除角色*/
	public removeRole(k: number, autoDestroy = false): BattleReportRole {
		const ov = this._role.remove(k);
		if (autoDestroy && ov) {
			ov.destroy();
		}
		return ov;
	}


	/**获取角色映射表-键值(外部改变将导致出错，只能用于遍历)*/
	public getRoleKeys(): number[] {
		return this._role.getKeys();
	}


	/**获取角色映射表-值(外部改变将导致出错，只能用于遍历)*/
	public getRoleValues(): BattleReportRole[] {
		return this._role.getValues();
	}


	/**清空角色映射表*/
	public clearRoleMap(autoDestroy = false): void {
		const ks = this._role.getKeys();
		for (let i = ks.length - 1; i >= 0; i--) {
			this.removeRole(ks[i], autoDestroy);
		}
	}



	/**通过枚举获取值*/
	public getV(k: E_BattleReportCamp): any {
		switch (k) {
			case E_BattleReportCamp.CAMP: return this._camp;
			case E_BattleReportCamp.BUFF: return this._buff;
			case E_BattleReportCamp.ROLE: return this._role;
			default: return null;
		}
	}


	/**通过枚举设置值*/
	public setV(k: E_BattleReportCamp, v: any): void {
		switch (k) {
			case E_BattleReportCamp.CAMP: this._camp = v; break;
			case E_BattleReportCamp.BUFF: this._buff = v; break;
			case E_BattleReportCamp.ROLE: this._role = v; break;
			default: break;
		}
	}


	/**初始化*/
	public resetProperty(fromDestroy = false): void {
		//阵营
		this._camp = 0;
		//buff
		if (this._buff) {
			this._buff.length = 0;
		}
		else {
			this._buff = [];
		}
		//角色
		if (this._role) {
			const list = this._role.getValues();
			for (let i = 0, len = list.length; i < len; i++) {
				list[i].destroy();
			}
			this._role.clear();
		}
		else {
			this._role = new HashMap<number, BattleReportRole>();
		}
	}


	/**序列化*/
	public stringify(toString: boolean): string | any {
		const json: any = {};
		if (this._camp) {
			json.camp = this._camp;
		}
		if (this._buff) {
			json.buff = this._buff;
		}
		if (this._role.size() > 0) {
			const ks = this._role.getKeys();
			const vs = this._role.getValues();
			const list: string[] = [];
			for (let i = 0, len = vs.length; i < len; i++) {
				list[i] = vs[i].stringify(false);
			}
			json.role = [ks, list];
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
		if (json.camp) {
			this._camp = json.camp;
		}
		if (json.buff) {
			this._buff = json.buff;
		}
		if (json.role) {
			const ks: number[] = json.role[0] || (json.role.getKeys ? json.role.getKeys() : null);	//对象可能是json或者结构体
			const vs: string[] = json.role[1] || (json.role.getValues ? json.role.getValues() : null);
			if (ks && vs && ks.length === vs.length) {
				for (let i = 0, len = vs.length; i < len; i++) {
					this._role.put(ks[i], BattleReportRole.create(vs[i]));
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
		byte.writeUint8(this._camp);
		//buff
		{
			const list = this._buff;
			if (list) {
				byte.writeUint32(list.length);
				for (let i = 0, len = list.length; i < len; i++) {
					byte.writeUint32(list[i]);
				}
			}
			else {
				byte.writeUint32(0);
			}
		}
		//角色
		{
			const ks = this._role.getKeys();
			const vs = this._role.getValues();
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
		this._camp = byte.readUint8();
		//buff
		{
			const len = byte.readUint32();
			for (let i = 0; i < len; i++) {
				this._buff[i] = byte.readUint32();
			}
		}
		//角色
		{
			const len = byte.readUint16();
			for (let i = 0; i < len; i++) {
				const k = byte.readUint16();
				const v = BattleReportRole.create();
				v.fromBytes(byte);
				this._role.put(k, v);
			}
		}
		return this;
	}


	/**克隆*/
	public clone(): BattleReportCamp {
		const byte = Byte.createFromPool();
		this.toBytes(byte);
		byte.pos = 0;
		const clonev = BattleReportCamp.create().fromBytes(byte);
		Byte.recoverToPool(byte);
		return clonev;
	}


	/**处理更新*/
	public processUpdate(jsonv: string): void {
		if (!jsonv) {
			return;
		}

		const eventID = BattleReportCamp.EVENT_ID;
		const us = JSON.parse(jsonv);

		for (let i = 0, len = us.length; i < len;) {
			const idx = us[i];
			//阵营
			if (idx === E_BattleReportCamp.CAMP) {
				const oldv = this._camp;
				this._camp = us[i + 1];
				IAsync.dispatch(eventID, idx, this._camp, oldv);
				i += 2;
				continue;
			}
			//buff
			if (idx === E_BattleReportCamp.BUFF) {
				const c: number = us[i + 1];
				const v: number = us[i + 2];
				if (c === 0) {
					const idx = this._buff.indexOf(v);
					if (idx >= 0) {
						this._buff.splice(idx, 1);
					}
				}
				else {
					const idx = this._buff.indexOf(v);
					if (idx === -1) {
						this._buff.push(v);
					}
				}
				IAsync.dispatch(eventID, idx, c, v);
				i += 3;
				continue;
			}

			//角色
			if (idx === E_BattleReportCamp.ROLE) {
				const k: number = us[i + 1];
				const ctrl: number = us[i + 2];
				if (ctrl === 0) {
					const oldv = this.removeRole(k);
					if (oldv) {
						oldv.destroy()
					}
				}
				else if (ctrl === 1) {
					const newv = BattleReportRole.create(us[i + 3]);
					const oldv = this.putRole(k, newv);
					if (oldv) {
						oldv.destroy()
					}
				}
				else {
					const curv = this.getRole(k);
					if (curv) {
						curv.processUpdate(us[i + 3]);
					}
					else {
						console.error('BattleReportCamp BattleReportRole is not exist when update! k = ' + k);
					}
				}
				IAsync.dispatch(eventID, idx, k, ctrl);
				i += ctrl === 0 ? 3 : 4;
				continue;
			}

			console.error('[Struct Data] can not find enum in BattleReportCamp with idx = ' + idx + ', version maybe wrong.')
		}

		//全更事件
		ITimer.callLater(this, this.dispatchTotalUpdate);
	}


	/**比对不一致结果*/
	public getCompareInfo(other: BattleReportCamp): string {
		if (!other) {
			return null;
		}

		const updates: any[] = [];

		if (this._camp !== other._camp) {
			updates.push(E_BattleReportCamp.CAMP, this._camp);
		}

		//buff
		{
			const idx = E_BattleReportCamp.BUFF;
			const rs = MathUtils.intersectSortedArray(this._buff, other._buff);
			if (rs[0].length > 0) {
				const list = rs[0];
				for (let i = 0, len = list.length; i < len; i++) {
					const newv = list[i];
					updates.push(idx, 1, newv);
				}
			}
			if (rs[1].length > 0) {
				const list = rs[1];
				for (let i = 0, len = list.length; i < len; i++) {
					const newv = list[i];
					updates.push(idx, 1, newv);
				}
			}
			if (rs[2].length > 0) {
				const list = rs[2];
				for (let i = 0, len = list.length; i < len; i++) {
					const oldv = list[i];
					updates.push(idx, 0, oldv);
				}
			}
		}

		//角色
		{
			const idx = E_BattleReportCamp.ROLE;
			const ks1 = this._role.getKeys();
			const ks2 = other._role.getKeys();
			const rs = MathUtils.intersectSortedArray(ks1, ks2);
			if (rs[0].length > 0) {
				const list = rs[0];
				for (let i = 0, len = list.length; i < len; i++) {
					const k = list[i];
					const newv = this.getRole(k);
					const oldv = other.getRole(k);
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
					const newv = this.getRole(k);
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
		IAsync.dispatch(BattleReportCamp.TOTAL_EVENT_ID, this.getV(0));
	}

}
