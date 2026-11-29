import subprocess


xml = subprocess.check_output(
[
"docker",
"exec",
"--user",
"gvm",
"greenbone-community-edition-gvm-tools-1",
"gvm-cli",
"--gmp-username",
"admin",
"--gmp-password",
"admin",
"socket",
"--xml",
"<get_reports/>"
]
)

with open("openvas_report.xml","wb") as f:
    f.write(xml)


print("Report exported")
