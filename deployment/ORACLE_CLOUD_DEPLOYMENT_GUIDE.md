# IntelliLearn AI — Oracle Cloud Always Free (ARM64) Deployment Guide

**Cost:** ₹0 / \$0 per month (stays strictly inside **Oracle Cloud Always Free** + **DuckDNS Free** + **Let's Encrypt Free**).  
**Stack:** Docker Compose · React + Nginx (HTTPS) · Spring Boot (Java 17) · FastAPI (Python 3.12, Hugging Face `paraphrase-multilingual-MiniLM-L12-v2`, Tesseract `eng+tel`, FAISS) · MySQL 8.4.

> **Never commit `.env.prod`, SSH keys (`*.key` / `*.pem`), backups, or API keys to GitHub.**  
> **Never expose ports `3306` (MySQL), `8080` (Spring Boot), or `8000` (FastAPI) publicly.**

---

## Step 1 — Create Your Free DuckDNS Subdomain (₹0/mo HTTPS)

Let's Encrypt cannot issue a standard SSL certificate for a bare IP address. DuckDNS gives you a free hostname forever:

1. Go to https://www.duckdns.org and sign in (Google / GitHub).
2. Under **sub domains**, choose a name (e.g., `intellilearn-kesari`) → click **add domain**.
3. Your free domain is now `intellilearn-kesari.duckdns.org`. (You will paste your VM's Public IP into it in Step 3.)

---

## Step 2 — Create an Oracle Cloud Always Free ARM64 VM (₹0/mo)

> **Warning:** Stay strictly on shapes/resources labeled **"Always Free-eligible"**. Do **not** upgrade to paid resources or purchase a domain.

1. Sign up / sign in at https://cloud.oracle.com.
   - Choose a home region close to India (e.g., `ap-mumbai-1` or `ap-hyderabad-1`).
2. Navigate to **Compute → Instances → Create instance**.
3. Set these options carefully:
   - **Name:** `intellilearn-ai-vm`
   - **Image:** **Ubuntu 22.04 LTS** or **Ubuntu 24.04 LTS** (Canonical)
   - **Shape:** Click **Change shape** → **Ampere** → **`VM.Standard.A1.Flex`**
     - **OCPUs:** `2` (Always Free allows up to 4 OCPUs total)
     - **Memory:** `12 GB` (Always Free allows up to 24 GB total)
     - Confirm badge says **Always Free-eligible**!
   - **Networking:** Create new VCN + Public Subnet, ensure **Assign a public IPv4 address** is checked.
   - **SSH keys:** Select **Generate a key pair for me** → click **Save Private Key** (keep the `.key` file safely on Windows, e.g., `C:\Users\Happy\.ssh\oracle-intellilearn.key` — never share or commit it!).
   - **Boot volume:** Keep **50 GB** or set up to **100 GB** (Always Free allows 200 GB total).
4. Click **Create**.
   - *Capacity note:* If Oracle shows **"Out of host capacity"**, retry later, try a different Availability Domain (`AD-1` / `AD-2` / `AD-3`), or start with `1 OCPU / 6 GB` temporarily — do not switch to a paid shape.
5. Once **Running**, copy the VM's **Public IPv4 address** (e.g., `129.xxx.xxx.xxx`).

---

## Step 3 — Point DuckDNS & Open ONLY Ports `22`, `80`, `443`

1. Return to https://www.duckdns.org → paste your VM's **Public IP** next to your subdomain → click **update ip**.
2. In Oracle Cloud Console → open your VM → click its **Subnet** → open the **Default Security List** → **Add Ingress Rules**:
   - **Rule 1 (HTTP):** Source CIDR `0.0.0.0/0`, Protocol `TCP`, Destination Port `80`
   - **Rule 2 (HTTPS):** Source CIDR `0.0.0.0/0`, Protocol `TCP`, Destination Port `443`
   - *(Port `22` SSH is normally already present — leave `3306`, `8000`, `8080` CLOSED!)*

---

## Step 4 — Connect from Windows PowerShell via SSH

Run on your **Windows laptop** (replace `<VM_PUBLIC_IP>` and key path):

```powershell
# Restrict private key permissions so Windows ssh accepts it
icacls "$env:USERPROFILE\.ssh\oracle-intellilearn.key" /inheritance:r
icacls "$env:USERPROFILE\.ssh\oracle-intellilearn.key" /grant:r "$($env:USERNAME):(R)"

# Connect to Ubuntu VM
ssh -i "$env:USERPROFILE\.ssh\oracle-intellilearn.key" ubuntu@<VM_PUBLIC_IP>
```

---

## Step 5 — Prepare Ubuntu Server (Docker + Firewall + Swap)

Run these commands **inside the Ubuntu VM** SSH session:

```bash
# Confirm ARM64 architecture
uname -m   # Expected: aarch64

# Update packages and install Docker + Compose plugin + gettext (envsubst)
sudo apt-get update && sudo apt-get upgrade -y
sudo apt-get install -y ca-certificates curl gnupg git gettext-base ufw

curl -fsSL https://get.docker.com | sudo sh
sudo usermod -aG docker ubuntu
newgrp docker

# Verify Docker & Compose
docker --version
docker compose version

# Open ports 22, 80, 443 in Ubuntu's firewall (never 3306, 8000, 8080)
sudo ufw allow OpenSSH
sudo ufw allow 80/tcp
sudo ufw allow 443/tcp
sudo ufw --force enable
sudo ufw status

# Optional safety net: add 2 GB swap for peak OCR / Docker build bursts
sudo fallocate -l 2G /swapfile
sudo chmod 600 /swapfile
sudo mkswap /swapfile
sudo swapon /swapfile
echo '/swapfile none swap sw 0 0' | sudo tee -a /etc/fstab
```

*(Oracle Ubuntu images sometimes block ports 80/443 in `iptables` even when `ufw` allows them — if Let's Encrypt fails to reach port 80, also run:)*
```bash
sudo iptables -I INPUT 6 -m state --state NEW -p tcp --dport 80 -j ACCEPT
sudo iptables -I INPUT 6 -m state --state NEW -p tcp --dport 443 -j ACCEPT
sudo netfilter-persistent save 2>/dev/null || true
```

---

## Step 6 — Clone Repo & Create Server-Only `.env.prod`

```bash
cd ~
git clone https://github.com/kesari-design/Intellilearn---AI.git intellilearn-ai
cd intellilearn-ai

cp .env.prod.example .env.prod
chmod 600 .env.prod

# Generate unique strong secrets (paste these values into .env.prod)
echo "MYSQL_ROOT_PASSWORD=$(openssl rand -base64 24)"
echo "DB_PASSWORD=$(openssl rand -base64 24)"
echo "JWT_SECRET=$(openssl rand -base64 48)"
echo "GEMINI_ENCRYPTION_KEY=$(openssl rand -base64 32)"
echo "INTERNAL_API_TOKEN=$(openssl rand -base64 32)"

# Edit .env.prod with your real values (DOMAIN_NAME, CERTBOT_EMAIL, secrets, ADMIN_EMAIL, ADMIN_PASSWORD)
nano .env.prod
```

*(Keep `AI_REQUIREMENTS_FILE=requirements.txt` and `EMBEDDING_PROVIDER=huggingface` so the stack runs 100% BYOK with no server-side API key needed. If ARM64 build or RAM shows any issue during Step 7, **stop and inspect logs before changing embedding providers**.)*

---

## Step 7 — Build, Launch & Enable Free HTTPS (Let's Encrypt)

```bash
cd ~/intellilearn-ai
bash deployment/oracle/scripts/init-ssl.sh
```

Wait for all 5 containers to build and turn healthy (first ARM64 build of PyTorch CPU + sentence-transformers + Maven takes ~8–15 minutes).

Verify:
```bash
# Container status & ARM64 health
docker compose -f docker-compose.prod.yml --env-file .env.prod ps

# Memory usage per container (confirm comfortably under 12 GB total)
docker stats --no-stream

# Verify active embedding provider & internal token protection
docker compose -f docker-compose.prod.yml --env-file .env.prod exec ai-service curl -s http://127.0.0.1:8000/api/v1/health
docker compose -f docker-compose.prod.yml --env-file .env.prod exec backend wget -qO- http://127.0.0.1:8080/api/v1/health

# Test automatic HTTPS certificate renewal (dry-run)
docker compose -f docker-compose.prod.yml --env-file .env.prod exec certbot certbot renew --dry-run

# Verify private ports are NOT reachable publicly (should only show 22, 80, 443)
sudo ss -tlnp
```

### Automatic Nginx Reload After Certificate Renewal (Secure Host Cron)
The `certbot` container intentionally does **not** mount `/var/run/docker.sock`. Add a daily host-side cron job that reloads Nginx cleanly **only** when a certificate file was renewed within the last 25 hours (without restarting any container):

```bash
(crontab -l 2>/dev/null; echo '0 3 * * * cd /home/ubuntu/intellilearn-ai && docker compose -f docker-compose.prod.yml --env-file .env.prod exec -T certbot sh -c '\''test -n "$(find -L /etc/letsencrypt/live -name fullchain.pem -mmin -1500 2>/dev/null)"'\'' && docker compose -f docker-compose.prod.yml --env-file .env.prod exec -T nginx sh -c '\''nginx -t && nginx -s reload'\'' >> /home/ubuntu/intellilearn-ssl-reload.log 2>&1') | crontab -
```

Verify from your browser: `https://<your-subdomain>.duckdns.org`!

---

## Step 8 — Automated Daily Backups & Off-VM Copies

### Daily Cron Backup on the VM
Backups default to `${HOME}/intellilearn-backups` (`/home/ubuntu/intellilearn-backups`), so no `sudo` is required:

```bash
# Test one manual backup first
cd ~/intellilearn-ai
bash deployment/oracle/scripts/backup.sh

# Schedule daily at 02:00 AM UTC (keeps last 7 backups)
(crontab -l 2>/dev/null; echo "0 2 * * * cd /home/ubuntu/intellilearn-ai && bash deployment/oracle/scripts/backup.sh >> /home/ubuntu/intellilearn-backup.log 2>&1") | crontab -
```

### Copy Backups Off-VM to Your Windows Laptop (`PowerShell`)
Always keep at least one backup **outside** the VM:
```powershell
mkdir "$env:USERPROFILE\IntelliLearnBackups" -Force
scp -r -i "$env:USERPROFILE\.ssh\oracle-intellilearn.key" ubuntu@<VM_PUBLIC_IP>:/home/ubuntu/intellilearn-backups/ "$env:USERPROFILE\IntelliLearnBackups\"
```

### Restore From a Backup (On Ubuntu VM)
```bash
cd ~/intellilearn-ai
bash deployment/oracle/scripts/restore.sh "${HOME}/intellilearn-backups/YYYY-MM-DD_HHMMSS"
```

---

## Step 9 — Updating the Website After Code Changes

On the Ubuntu VM:
```bash
cd ~/intellilearn-ai
git pull origin main
docker compose -f docker-compose.prod.yml --env-file .env.prod up -d --build
```
*(Never run `docker compose down -v` — the `-v` flag deletes persistent volumes including MySQL, PDFs, and FAISS indexes!)*

---

## Step 10 — Checking Logs & Troubleshooting

```bash
# View recent logs for any service
docker compose -f docker-compose.prod.yml --env-file .env.prod logs -f backend
docker compose -f docker-compose.prod.yml --env-file .env.prod logs -f ai-service
docker compose -f docker-compose.prod.yml --env-file .env.prod logs -f nginx
docker compose -f docker-compose.prod.yml --env-file .env.prod logs -f mysql

# Check disk space
df -h
docker system df

# Test MySQL schema tables (zero sample users should exist except your configured ADMIN)
docker compose -f docker-compose.prod.yml --env-file .env.prod exec mysql sh -c \
  'MYSQL_PWD="$MYSQL_ROOT_PASSWORD" mysql -u root -e "SHOW TABLES; SELECT id, email, role, enabled FROM users;" "$MYSQL_DATABASE"'
```

### Common Troubleshooting
- **DuckDNS cert failed:** Confirm `nslookup <your-domain>.duckdns.org` returns your VM IP, and both Oracle VCN Security List **and** Ubuntu `ufw`/`iptables` allow port `80`.
- **PDF upload returns HTTP 413:** Confirm `client_max_body_size 55M;` is present in `deployment/oracle/nginx/active.conf` and reload Nginx.
- **ARM64 `torch` or `sentence-transformers` build failure / high RAM:** Check `logs ai-service` and `docker stats --no-stream`; report the exact error before switching `EMBEDDING_PROVIDER` so dimensions stay consistent.
- **Swagger UI:** Disabled in production (`SWAGGER_ENABLED=false`). To debug temporarily, set `SWAGGER_ENABLED=true` in `.env.prod`, restart `backend`, and disable again immediately afterward.
